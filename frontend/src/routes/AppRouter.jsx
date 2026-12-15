import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { useTenant } from '../hooks/useTenant';
import { BrandingProvider } from '../context/BrandingContext';
import Loading from '../components/Loading';
import TenantNotFound from '../components/TenantNotFound';
import Login from '../pages/Login';

export default function AppRouter() {
    const { tenant, loading, error } = useTenant();

    if (loading) {
        return <Loading />;
    }

    if (error || !tenant) {
        return <TenantNotFound status={error} />;
    }

    return (
        <BrandingProvider
            primaryColor={tenant.branding?.primaryColor}
            companyName={tenant.companyName}
            logoUrl={tenant.branding?.logo}
        >
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login tenant={tenant} />} />
                    <Route path="*" element={<Login tenant={tenant} />} />
                </Routes>
            </BrowserRouter>
        </BrandingProvider>
    );
}
