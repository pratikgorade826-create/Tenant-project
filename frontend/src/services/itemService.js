import axios from 'axios';
import { getApiBaseUrl } from '../config/api';
import { getAuthHeaders } from './authService';

const REQUEST_TIMEOUT = 5000;

function handleRequestError(error, fallbackMessage) {
    const backendMessage = error?.response?.data?.message || error?.response?.data?.error;

    if (backendMessage) {
        const enrichedError = new Error(backendMessage);
        enrichedError.status = error.response.status;
        enrichedError.response = error.response;
        throw enrichedError;
    }

    if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
        const timeoutError = new Error('Request timed out. Please try again.');
        timeoutError.status = 408;
        timeoutError.code = error.code;
        throw timeoutError;
    }

    if (error instanceof Error) {
        throw error;
    }

    throw new Error(fallbackMessage);
}

export const fetchProjects = async ({ search, status, priority, page = 1, limit = 6 } = {}) => {
    try {
        const params = { page, limit };
        if (typeof search === 'string' && search.trim()) {
            params.search = search.trim();
        }
        if (status && status !== 'all') {
            params.status = status;
        }
        if (priority && priority !== 'all') {
            params.priority = priority;
        }

        const response = await axios.get(`${getApiBaseUrl()}/projects`, {
            params,
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return {
            total: response.data?.total ?? 0,
            page: response.data?.page ?? page,
            limit: response.data?.limit ?? limit,
            totalPages: response.data?.totalPages ?? 0,
            projects: Array.isArray(response.data?.projects) ? response.data.projects : [],
        };
    } catch (error) {
        handleRequestError(error, 'Failed to fetch projects.');
    }
};

export const fetchProjectById = async (id) => {
    if (!id) {
        throw new Error('Project ID is required.');
    }

    try {
        const response = await axios.get(`${getApiBaseUrl()}/projects/${id}`, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data?.project ?? null;
    } catch (error) {
        handleRequestError(error, 'Failed to load project details.');
    }
};

export const createProject = async (payload) => {
    try {
        const response = await axios.post(`${getApiBaseUrl()}/projects`, payload, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data?.project ?? response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to create project.');
    }
};

export const updateProject = async (id, payload) => {
    if (!id) {
        throw new Error('Project ID is required.');
    }

    try {
        const response = await axios.put(`${getApiBaseUrl()}/projects/${id}`, payload, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data?.project ?? response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to update project.');
    }
};

export const deleteProject = async (id) => {
    if (!id) {
        throw new Error('Project ID is required.');
    }

    try {
        const response = await axios.delete(`${getApiBaseUrl()}/projects/${id}`, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to delete project.');
    }
};

export const fetchItems = async () => (await fetchProjects()).projects;
export const createItem = createProject;
export const updateItem = updateProject;
export const deleteItem = deleteProject;
