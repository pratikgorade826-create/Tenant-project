import axios from 'axios';
import { getAdminApiBaseUrl } from '../config/api';

const REQUEST_TIMEOUT = 5000;

export const fetchAdminTenants = async ({ status, search } = {}) => {
    const params = {};
    if (status && status !== 'all') {
        params.status = status;
    }
    if (typeof search === 'string' && search.trim()) {
        params.search = search.trim();
    }

    const response = await axios.get(`${getAdminApiBaseUrl()}/admin/tenants`, {
        params,
        timeout: REQUEST_TIMEOUT,
    });

    return Array.isArray(response.data?.tenants) ? response.data.tenants : [];
};

export const createAdminTenant = async (payload) => {
    const response = await axios.post(`${getAdminApiBaseUrl()}/admin/tenants`, payload, {
        timeout: REQUEST_TIMEOUT,
    });
    return response.data?.tenant ?? response.data;
};

export const updateAdminTenantStatus = async (id, status) => {
    const response = await axios.patch(
        `${getAdminApiBaseUrl()}/admin/tenants/${id}/status`,
        { status },
        { timeout: REQUEST_TIMEOUT }
    );
    return response.data?.tenant ?? response.data;
};
