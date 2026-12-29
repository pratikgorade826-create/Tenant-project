import { createContext, useContext, useEffect, useState } from 'react';
import {
    loginUser,
    getStoredToken,
    fetchSession,
    clearStoredToken,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ tenant, children }) {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const subdomain = tenant?.subdomain;

    useEffect(() => {
        let isMounted = true;

        const restoreSession = async () => {
            if (!subdomain || !getStoredToken(subdomain)) {
                if (isMounted) {
                    setAuthLoading(false);
                }
                return;
            }

            try {
                const res = await fetchSession(subdomain);
                if (isMounted) {
                    setUser(res?.user ?? null);
                }
            } catch {
                clearStoredToken(subdomain);
                if (isMounted) {
                    setUser(null);
                }
            } finally {
                if (isMounted) {
                    setAuthLoading(false);
                }
            }
        };

        restoreSession();

        return () => {
            isMounted = false;
        };
    }, [subdomain]);

    const login = async (email, password) => {
        const res = await loginUser(subdomain, email, password);
        setUser(res?.user ?? null);
        return res;
    };

    const logout = () => {
        clearStoredToken(subdomain);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, authLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}
