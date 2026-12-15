
import { useState, useEffect } from 'react';
import { fetchCurrentTenant } from '../services/tenantService';

export function useTenant() {
    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;

        const loadTenant = async () => {
            try {
                const data = await fetchCurrentTenant();

                if (isMounted) {
                    if (!data) {
                        setError(404);
                    } else {
                        setTenant(data);
                        setError(null);
                    }
                }
            } catch (err) {
                if (isMounted) {
                    if (err.response?.status) {
                        setError(err.response.status);
                    } else if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
                        setError(408);
                    } else {
                        setError(503);
                    }
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadTenant();

        return () => {
            isMounted = false;
        };
    }, []);

    return { tenant, loading, error };
}
