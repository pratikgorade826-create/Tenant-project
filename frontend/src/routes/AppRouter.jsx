
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { useTenant } from '../hooks/useTenant';
import Loading from '../components/Loading';
import TenantNotFound from '../components/TenantNotFound';
import Login from '../pages/Login';

export default function AppRouter() {

    const { tenant, loading, error } = useTenant();

    // Show loading screen
    if (loading) {
        return <Loading />;
    }

    // Show 404 page if tenant is not found
    if (error || !tenant) {
        return <TenantNotFound />;
    }

    // Show login page if tenant exists
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="*"
                    element={<Login tenant={tenant} />}
                />
            </Routes>
        </BrowserRouter>
    );
}
