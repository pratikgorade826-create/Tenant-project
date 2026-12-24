import axios from 'axios';
import {
    getApiBaseUrl,
    getHostSubdomain,
    setActiveSubdomain,
    clearActiveSubdomain,
} from '../config/api';

const TOKEN_KEY = 'tenantos_jwt';

export const loginUser = async (email, password, subdomain) => {
    const resolvedSubdomain =
        (typeof subdomain === 'string' && subdomain.trim().toLowerCase()) ||
        getHostSubdomain();

    if (!resolvedSubdomain) {
        throw new Error('Company subdomain is required to sign in.');
    }

    try {
        const response = await axios.post(
            `${getApiBaseUrl(resolvedSubdomain)}/auth/login`,
            { email, password },
            { timeout: 5000 }
        );

        const data = response.data;
        const token = data?.token || data?.accessToken || data?.jwt;

        if (
            typeof token === 'string' &&
            token.trim() &&
            typeof localStorage !== 'undefined'
        ) {
            localStorage.setItem(TOKEN_KEY, token.trim());
            setActiveSubdomain(data?.tenant?.subdomain || resolvedSubdomain);
        }

        return data;
    } catch (error) {
        const backendMessage =
            error.response?.data?.message ||
            error.response?.data?.error;

        if (backendMessage) {
            const enrichedError = new Error(backendMessage);
            enrichedError.status = error.response.status;
            enrichedError.response = error.response;
            throw enrichedError;
        }

        if (
            error.code === 'ECONNABORTED' ||
            error.message?.toLowerCase().includes('timeout')
        ) {
            const timeoutError = new Error(
                'Login request timed out. Please try again.'
            );
            timeoutError.status = 408;
            timeoutError.code = error.code;
            throw timeoutError;
        }

        throw error;
    }
};

export const getAuthHeaders = () => {
    if (typeof localStorage === 'undefined') {
        return {};
    }

    const token = localStorage.getItem(TOKEN_KEY);

    if (typeof token === 'string' && token.trim()) {
        return {
            Authorization: `Bearer ${token.trim()}`,
        };
    }

    return {};
};

export const logoutUser = () => {
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(TOKEN_KEY);
    }
    clearActiveSubdomain();
};

axios.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const requestUrl = error.config?.url || '';
        const isPublicOrAuthRequest =
            requestUrl.includes('/tenant/me') ||
            requestUrl.includes('/auth/login') ||
            requestUrl.includes('/admin/tenants');

        if ((status === 401 || status === 403) && !isPublicOrAuthRequest) {
            logoutUser();
            if (typeof localStorage !== 'undefined') {
                localStorage.removeItem('tenantos_user');
                localStorage.removeItem('tenantos_tenant');
            }

            if (
                typeof window !== 'undefined' &&
                window.location.pathname !== '/login'
            ) {
                window.location.assign('/login');
            }
        }

        return Promise.reject(error);
    }
);
