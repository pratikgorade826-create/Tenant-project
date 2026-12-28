import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { useTenant } from '../hooks/useTenant';
import { useAuth } from '../hooks/useAuth';
import { BrandingProvider } from '../context/BrandingContext';

import Loading from '../components/Loading';
import TenantNotFound from '../components/TenantNotFound';
import ProtectedRoute from '../components/ProtectedRoute';

import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';

const FALLBACK_TENANT = {
    companyName: 'TenantOS',
    subdomain: '',
    branding: {
        primaryColor: '#2563eb',
        logo: '',
    },
};

export default function AppRouter() {
    const { tenant, loading, error } = useTenant();
    const { user, tenantContext, authError, setAuthError, signIn, signUp, signOut } = useAuth();

    if (loading) {
        return <Loading />;
    }

    if (error === 403 || error === 404) {
        return <TenantNotFound status={error} />;
    }

    const activeTenant = tenant || tenantContext || FALLBACK_TENANT;

    const handleLogin = async (formData) => {
        return await signIn(formData.email, formData.password, formData.subdomain);
    };

    const handleSignUp = async (formData) => {
        return await signUp(
            formData.name,
            formData.email,
            formData.password,
            formData.subdomain
        );
    };

    const handleClearAuthError = () => {
        setAuthError(null);
    };

    return (
        <BrandingProvider
            primaryColor={activeTenant.branding?.primaryColor}
            companyName={activeTenant.companyName}
            logoUrl={activeTenant.branding?.logo}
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
                                    tenant={activeTenant}
                                    onSubmit={handleLogin}
                                    onSignUp={handleSignUp}
                                    onClearAuthError={handleClearAuthError}
                                    authError={authError}
                                />
                            )
                        }
                    />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute user={user}>
                                <Dashboard
                                    tenant={activeTenant}
                                    user={user}
                                    onLogout={signOut}
                                />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to={user ? '/dashboard' : '/login'}
                                replace
                            />
                        }
                    />
                </Routes>
            </BrowserRouter>
        </BrandingProvider>
    );
}
