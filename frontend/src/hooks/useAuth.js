import { useState } from 'react';
import { getActiveSubdomain } from '../config/api';
import { getStoredToken, loginUser, registerUser, logoutUser } from '../services/authService';

const USER_KEY = 'tenantos_user';
const TENANT_KEY = 'tenantos_tenant';

function readStoredJson(key) {
    if (typeof localStorage === 'undefined') {
        return null;
    }

    try {
        const token = getStoredToken(getActiveSubdomain());
        const raw = localStorage.getItem(key);
        if (!token || !raw) {
            return null;
        }
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
        localStorage.removeItem(key);
        return null;
    }
}

function extractUser(data) {
    if (!data || typeof data !== 'object') {
        return null;
    }

    if (data.user && typeof data.user === 'object') {
        return data.user;
    }

    const rest = { ...data };
    delete rest.token;
    delete rest.accessToken;
    delete rest.jwt;
    delete rest.tenant;
    return Object.keys(rest).length > 0 ? rest : null;
}

export function useAuth() {
    const [user, setUser] = useState(() => readStoredJson(USER_KEY));
    const [tenantContext, setTenantContext] = useState(() => readStoredJson(TENANT_KEY));
    const [authError, setAuthError] = useState(null);

    const persistSession = (data) => {
        const authenticatedUser = extractUser(data);
        const authenticatedTenant = data?.tenant && typeof data.tenant === 'object' ? data.tenant : null;

        if (typeof localStorage !== 'undefined') {
            if (authenticatedUser) {
                localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
            }
            if (authenticatedTenant) {
                localStorage.setItem(TENANT_KEY, JSON.stringify(authenticatedTenant));
            }
        }

        setUser(authenticatedUser);
        if (authenticatedTenant) {
            setTenantContext(authenticatedTenant);
        }
        return data;
    };

    const signIn = async (email, password, subdomain) => {
        setAuthError(null);

        try {
            const data = await loginUser(subdomain, email, password);
            return persistSession(data);
        } catch (error) {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                'Authentication failed. Please try again.';
            setAuthError(message);
            return null;
        }
    };

    const signUp = async (name, email, password, subdomain) => {
        setAuthError(null);

        try {
            const data = await registerUser(subdomain, name, email, password);
            return persistSession(data);
        } catch (error) {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                'Signup failed. Please try again.';
            setAuthError(message);
            return null;
        }
    };

    const signOut = () => {
        logoutUser(tenantContext?.subdomain || getActiveSubdomain());

        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(USER_KEY);
            localStorage.removeItem(TENANT_KEY);
        }

        setUser(null);
        setTenantContext(null);
        setAuthError(null);
    };

    return {
        user,
        tenantContext,
        authError,
        setAuthError,
        signIn,
        signUp,
        signOut,
    };
}
