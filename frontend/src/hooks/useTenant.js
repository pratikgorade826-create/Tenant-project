
import { useState, useEffect } from 'react';
import { fetchCurrentTenant } from '../services/tenantService';

export function useTenant() {
    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchCurrentTenant()
            .then((data) => setTenant(data))
            .catch((err) => setError(err.response?.status || 500))
            .finally(() => setLoading(false));
    }, []);

    return { tenant, loading, error };
}
