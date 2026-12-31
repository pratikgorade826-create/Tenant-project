const SUBDOMAIN_STORAGE_KEY = 'tenantos_subdomain';

export const getHostSubdomain = () => {
    if (typeof window === 'undefined') {
        return '';
    }

    const parts = window.location.hostname.toLowerCase().split('.');
    if (parts.length >= 2 && parts[1] === 'localhost' && parts[0] !== 'www' && parts[0] !== 'localhost') {
        return parts[0];
    }

    return '';
};

export const getActiveSubdomain = () => {
    const hostSub = getHostSubdomain();
    if (hostSub) {
        return hostSub;
    }

    if (typeof localStorage !== 'undefined') {
        return (localStorage.getItem(SUBDOMAIN_STORAGE_KEY) || '').trim().toLowerCase();
    }

    return '';
};

export const setActiveSubdomain = (subdomain) => {
    if (typeof localStorage === 'undefined') {
        return;
    }
    const clean = typeof subdomain === 'string' ? subdomain.trim().toLowerCase() : '';
    if (clean) {
        localStorage.setItem(SUBDOMAIN_STORAGE_KEY, clean);
    }
};

export const clearActiveSubdomain = () => {
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(SUBDOMAIN_STORAGE_KEY);
    }
};

export const getAdminApiBaseUrl = () => {
    const configured =
        import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL;
    if (typeof configured === 'string' && configured.trim()) {
        return configured.trim().replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined' && window.location?.hostname) {
        const { protocol, hostname } = window.location;
        return `${protocol}//${hostname}:5000/api`;
    }
    return 'http://localhost:5000/api';
};

export const getApiBaseUrl = (explicitSubdomain) => {
    const base = getAdminApiBaseUrl();
    const sub =
        (typeof explicitSubdomain === 'string' && explicitSubdomain.trim().toLowerCase()) ||
        getActiveSubdomain();

    try {
        const parsed = new URL(base);
        if (sub && (parsed.hostname === 'localhost' || parsed.hostname.endsWith('.localhost'))) {
            parsed.hostname = `${sub}.localhost`;
        }
        return parsed.toString().replace(/\/$/, '');
    } catch {
        const host = sub ? `${sub}.localhost` : (typeof window !== 'undefined' ? window.location.hostname : 'localhost');
        return `http://${host}:5000/api`;
    }
};
