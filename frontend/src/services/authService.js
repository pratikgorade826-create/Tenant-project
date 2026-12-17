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

        if (typeof token === 'string' && token.trim() && typeof localStorage !== 'undefined') {
            localStorage.setItem(TOKEN_KEY, token.trim());
        }

        return data;
    } catch (error) {
        const backendMessage = error.response?.data?.message || error.response?.data?.error;

        if (backendMessage) {
            const enrichedError = new Error(backendMessage);
            enrichedError.status = error.response.status;
            enrichedError.response = error.response;
            throw enrichedError;
        }

        if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
            const timeoutError = new Error('Login request timed out. Please try again.');
            timeoutError.status = 408;
            timeoutError.code = error.code;
            throw timeoutError;
        }

        throw error;
    }
};
