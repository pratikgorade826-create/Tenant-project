import { createContext, useContext, useState } from 'react';
import { loginUser, clearStoredToken } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ tenant, children }) {
    const [user, setUser] = useState(null);
    const [authLoading] = useState(true);
    const subdomain = tenant?.subdomain;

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
