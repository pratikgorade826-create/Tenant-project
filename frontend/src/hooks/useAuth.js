import { useState } from 'react';
import { loginUser, logoutUser } from '../services/authService';

const TOKEN_KEY = 'tenantos_jwt';
const USER_KEY = 'tenantos_user';

function getStoredUser() {
    if (typeof localStorage === 'undefined') {
        return null;
    }

    try {
        const token = localStorage.getItem(TOKEN_KEY);
        const rawUser = localStorage.getItem(USER_KEY);

        if (!token || !rawUser) {
            return null;
        }

        const parsedUser = JSON.parse(rawUser);
        return parsedUser && typeof parsedUser === 'object' ? parsedUser : null;
    } catch {
        localStorage.removeItem(USER_KEY);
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
    return Object.keys(rest).length > 0 ? rest : null;
}

export function useAuth() {
    const [user, setUser] = useState(() => getStoredUser());
    const [authError, setAuthError] = useState(null);

    const signIn = async (email, password) => {
        setAuthError(null);

        try {
            const data = await loginUser(email, password);
            const authenticatedUser = extractUser(data);

            if (authenticatedUser && typeof localStorage !== 'undefined') {
                localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
            }

            setUser(authenticatedUser);
            return data;
        } catch (error) {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                'Authentication failed. Please try again.';
            setAuthError(message);
            return null;
        }
    };

    const signOut = () => {
        logoutUser();

        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(USER_KEY);
        }

        setUser(null);
        setAuthError(null);
    };

    return {
        user,
        authError,
        setAuthError,
        signIn,
        signOut,
    };
}
