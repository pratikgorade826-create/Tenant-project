import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { useTenant } from '../hooks/useTenant';
import { AuthProvider, useAuth } from '../context/AuthContext';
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

function AppRoutes({ activeTenant }) {
    const { user, authLoading, login, logout } = useAuth();
    const [authError, setAuthError] = useState(null);

    const handleLogin = async (formData) => {
        setAuthError(null);
        try {
            return await login(formData.email, formData.password);
        } catch (err) {
            setAuthError(
                err?.response?.data?.message ||
                err?.message ||
                'Authentication failed. Please try again.'
            );
            return null;
        }
    };

    const handleClearAuthError = () => {
        setAuthError(null);
    };

    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={
                        !authLoading && user ? (
                            <Navigate to="/dashboard" replace />
                        ) : (
                            <Login
                                tenant={activeTenant}
                                onSubmit={handleLogin}
                                onClearAuthError={handleClearAuthError}
                                authError={authError}
                            />
                        )
                    }
                />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard
                                tenant={activeTenant}
                                user={user}
                                onLogout={logout}
                            />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="*"
                    element={
                        <Navigate
                            to={!authLoading && user ? '/dashboard' : '/login'}
                            replace
                        />
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default function AppRouter() {
    const { tenant, loading, error } = useTenant();

    if (loading) {
        return <Loading />;
    }

    if (error === 403 || error === 404) {
        return <TenantNotFound status={error} />;
    }

    const activeTenant = tenant || FALLBACK_TENANT;

    return (
        <BrandingProvider
            primaryColor={activeTenant.branding?.primaryColor}
            companyName={activeTenant.companyName}
            logoUrl={activeTenant.branding?.logo}
        >
            <AuthProvider tenant={activeTenant}>
                <AppRoutes activeTenant={activeTenant} />
            </AuthProvider>
        </BrandingProvider>
    );
}
