
import axios from 'axios';
import { getApiBaseUrl } from '../config/api';

const TOKEN_KEY = 'tenantos_jwt';

export const loginUser = async (email, password) => {
    try {
        const response = await axios.post(
            `${getApiBaseUrl()}/auth/login`,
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
            Authorization: `Bearer ${token.trim()}`
        };
    }

    return {};
};

export const logoutUser = () => {
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(TOKEN_KEY);
    }
};

// Axios response interceptor: handle expired or rejected authentication
axios.interceptors.response.use(
    (response) => {
        // Return successful responses normally
        return response;
    },
    (error) => {
        const status = error.response?.status;
        const requestUrl = error.config?.url || '';
        const isTenantContextRequest = requestUrl.includes('/tenant/me');

        // Automatically log out when the server returns 401 or 403 for auth/resource calls
        // (skip /tenant/me so suspended workspaces display the 403 screen instead of redirecting)
        if (status === 401 || (status === 403 && !isTenantContextRequest)) {
            logoutUser();

            // Redirect the user to the login page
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
