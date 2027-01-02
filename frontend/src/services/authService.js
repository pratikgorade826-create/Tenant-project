import axios from 'axios';
import {
    getApiBaseUrl,
    getHostSubdomain,
    getActiveSubdomain,
    setActiveSubdomain,
    clearActiveSubdomain,
} from '../config/api';

const TOKEN_KEY_PREFIX = 'tenantos_token_';

const normalizeSubdomain = (subdomain) => {
    if (typeof subdomain !== 'string') {
        return '';
    }
    const cleaned = subdomain.trim().toLowerCase();
    return /^[a-z0-9-]+$/.test(cleaned) ? cleaned : '';
};

const resolveSubdomain = (subdomain) =>
    normalizeSubdomain(subdomain) || getActiveSubdomain();

const extractSubdomainFromUrl = (rawUrl) => {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
        return '';
    }
    try {
        const { hostname } = new URL(rawUrl);
        const parts = hostname.toLowerCase().split('.');
        if (
            parts.length >= 2 &&
            parts[1] === 'localhost' &&
            parts[0] !== 'www' &&
            parts[0] !== 'localhost'
        ) {
            return normalizeSubdomain(parts[0]);
        }
    } catch {
        return '';
    }
    return '';
};

export const getTokenKey = (subdomain) => {
    const resolved = normalizeSubdomain(subdomain);
    return `${TOKEN_KEY_PREFIX}${resolved || 'default'}`;
};

export const getStoredToken = (subdomain) => {
    if (typeof localStorage === 'undefined') {
        return null;
    }

    const token = localStorage.getItem(getTokenKey(resolveSubdomain(subdomain)));
    if (typeof token === 'string' && token.trim()) {
        return token.trim();
    }

    return null;
};

export const setStoredToken = (subdomain, token) => {
    if (typeof localStorage === 'undefined') {
        return;
    }

    if (typeof token === 'string' && token.trim()) {
        localStorage.setItem(getTokenKey(resolveSubdomain(subdomain)), token.trim());
    }
};

export const clearStoredToken = (subdomain) => {
    if (typeof localStorage === 'undefined') {
        return;
    }

    localStorage.removeItem(getTokenKey(resolveSubdomain(subdomain)));
};

const handleAuthResponseError = (error, subdomain) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isPublicOrAuthRequest =
        requestUrl.includes('/tenant/me') ||
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/admin/tenants');

    if (status === 429) {
        const rateLimitError = new Error(
            error.response?.data?.message ||
            'Too many requests. Please wait a moment and try again.'
        );
        rateLimitError.status = 429;
        rateLimitError.response = error.response;
        return Promise.reject(rateLimitError);
    }

    if ((status === 401 || status === 403) && !isPublicOrAuthRequest) {
        const activeSubdomain = getActiveSubdomain();
        const targetSubdomain =
            normalizeSubdomain(subdomain) ||
            extractSubdomainFromUrl(error.config?.baseURL) ||
            extractSubdomainFromUrl(requestUrl) ||
            activeSubdomain;
        const affectsActiveTenant =
            !targetSubdomain || targetSubdomain === activeSubdomain;

        logoutUser(targetSubdomain);
        if (affectsActiveTenant && typeof localStorage !== 'undefined') {
            localStorage.removeItem('tenantos_user');
            localStorage.removeItem('tenantos_tenant');
        }

        if (
            affectsActiveTenant &&
            typeof window !== 'undefined' &&
            window.location.pathname !== '/login'
        ) {
            window.location.assign('/login');
        }
    }

    return Promise.reject(error);
};

export const createAuthClient = (subdomain) => {
    const resolvedSubdomain = resolveSubdomain(subdomain);

    const client = axios.create({
        baseURL: getApiBaseUrl(resolvedSubdomain),
        timeout: 6000,
    });

    client.interceptors.request.use(
        (config) => {
            const token = getStoredToken(resolvedSubdomain);
            if (token) {
                config.headers = config.headers || {};
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        },
        (error) => Promise.reject(error)
    );

    client.interceptors.response.use(
        (response) => response,
        (error) => handleAuthResponseError(error, resolvedSubdomain)
    );

    return client;
};

const persistAuthToken = (data, fallbackSubdomain) => {
    const token = data?.token || data?.accessToken || data?.jwt;

    if (typeof token === 'string' && token.trim()) {
        const targetSubdomain = normalizeSubdomain(data?.tenant?.subdomain) || fallbackSubdomain;
        setStoredToken(targetSubdomain, token);
        setActiveSubdomain(targetSubdomain);
    }
};

const enrichAuthError = (error, timeoutMessage) => {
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
        const timeoutError = new Error(timeoutMessage);
        timeoutError.status = 408;
        timeoutError.code = error.code;
        throw timeoutError;
    }

    throw error;
};

export const loginUser = async (subdomain, email, password) => {
    const resolvedSubdomain =
        normalizeSubdomain(subdomain) || getHostSubdomain();

    if (!resolvedSubdomain) {
        throw new Error('Company subdomain is required to sign in.');
    }

    try {
        const client = createAuthClient(resolvedSubdomain);
        const response = await client.post('/auth/login', { email, password });

        const data = response.data;
        persistAuthToken(data, resolvedSubdomain);

        return data;
    } catch (error) {
        enrichAuthError(error, 'Login request timed out. Please try again.');
    }
};

export const registerUser = async (subdomain, name, email, password) => {
    const resolvedSubdomain =
        normalizeSubdomain(subdomain) || getHostSubdomain();

    if (!resolvedSubdomain) {
        throw new Error('Company subdomain is required to sign up.');
    }

    try {
        const client = createAuthClient(resolvedSubdomain);
        const response = await client.post('/auth/register', {
            name,
            email,
            password,
        });

        const data = response.data;
        persistAuthToken(data, resolvedSubdomain);

        return data;
    } catch (error) {
        enrichAuthError(error, 'Signup request timed out. Please try again.');
    }
};

export const fetchSession = async (subdomain) => {
    const resolvedSubdomain = resolveSubdomain(subdomain);
    const client = createAuthClient(resolvedSubdomain);
    const response = await client.get('/tenant/session');
    return response.data;
};

export const getAuthHeaders = (subdomain) => {
    const token = getStoredToken(resolveSubdomain(subdomain));

    if (token) {
        return {
            Authorization: `Bearer ${token}`,
        };
    }

    return {};
};

export const logoutUser = (subdomain) => {
    const activeSubdomain = getActiveSubdomain();
    const targetSubdomain = normalizeSubdomain(subdomain) || activeSubdomain;

    clearStoredToken(targetSubdomain);

    if (targetSubdomain && targetSubdomain === activeSubdomain) {
        clearActiveSubdomain();
    }
};

axios.interceptors.response.use(
    (response) => response,
    (error) => handleAuthResponseError(error)
);
