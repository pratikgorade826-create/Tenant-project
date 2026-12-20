
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../hooks/useAuth';
import { BrandingProvider } from '../context/BrandingContext';

import Loading from '../components/Loading';
import TenantNotFound from '../components/TenantNotFound';
import ProtectedRoute from '../components/ProtectedRoute';

import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';

export default function AppRouter() {
    const { tenant, loading, error } = useTenant();
    const { user, signIn, authError } = useAuth();

    if (loading) {
        return <Loading />;
    }

    if (error || !tenant) {
        return <TenantNotFound status={error} />;
    }

    const handleLogin = async (formData) => {
        return await signIn(formData.email, formData.password);
    };

    return (
        <BrandingProvider
            primaryColor={tenant.branding?.primaryColor}
            companyName={tenant.companyName}
            logoUrl={tenant.branding?.logo}
        >
            <BrowserRouter>
                <Routes>
                    <Route
                        path="/login"
                        element={
                            user ? (
                                <Navigate to="/dashboard" replace />
                            ) : (
                                <Login
                                    tenant={tenant}
                                    onSubmit={handleLogin}
                                    authError={authError}
                                />
                            )
                        }
                    />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute user={user}>
                                <Dashboard tenant={tenant} />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to={user ? "/dashboard" : "/login"}
                                replace
                            />
                        }
                    />
                </Routes>
            </BrowserRouter>
        </BrandingProvider>
    );
}
