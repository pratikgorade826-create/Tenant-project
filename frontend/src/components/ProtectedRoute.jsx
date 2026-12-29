import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function ProtectedRoute({ children }) {
    const { user, authLoading } = useAuth() || {};

    if (authLoading) {
        return <Loading message="Verifying workspace session..." />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return children;
}
