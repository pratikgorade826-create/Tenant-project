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

export const fetchItems = async () => {
    try {
        const response = await axios.get(`${getApiBaseUrl()}/items`, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return Array.isArray(response.data?.items) ? response.data.items : [];
    } catch (error) {
        handleRequestError(error, 'Failed to fetch workspace items.');
    }
};

export const createItem = async (payload) => {
    try {
        const response = await axios.post(`${getApiBaseUrl()}/items`, payload, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data?.item ?? response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to create workspace item.');
    }
};

export const updateItem = async (id, payload) => {
    if (!id) {
        throw new Error('Item ID is required.');
    }

    try {
        const response = await axios.patch(`${getApiBaseUrl()}/items/${id}`, payload, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data?.item ?? response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to update workspace item.');
    }
};

export const deleteItem = async (id) => {
    if (!id) {
        throw new Error('Item ID is required.');
    }

    try {
        const response = await axios.delete(`${getApiBaseUrl()}/items/${id}`, {
            headers: getAuthHeaders(),
            timeout: REQUEST_TIMEOUT,
        });

        return response.data;
    } catch (error) {
        handleRequestError(error, 'Failed to delete workspace item.');
    }
};
