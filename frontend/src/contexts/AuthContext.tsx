import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import api from '../lib/api.ts';

export interface User {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
}

interface AuthContextData {
    signed: boolean;
    user: User | null;
    loading: boolean;
    signIn: (user: User) => void;
    signOut: () => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

/**
 * A sessão fica no cookie HttpOnly do Laravel. Ao abrir o app perguntamos ao
 * servidor quem está logado (/auth/me) — nada sensível fica no localStorage.
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const signOut = useCallback(() => setUser(null), []);

    useEffect(() => {
        api.get('/auth/me')
            .then((response) => setUser(response.data.data))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));

        window.addEventListener('auth:unauthorized', signOut);
        return () => window.removeEventListener('auth:unauthorized', signOut);
    }, [signOut]);

    const signIn = (user: User) => setUser(user);

    return (
        <AuthContext.Provider value={{ signed: !!user, user, loading, signIn, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
