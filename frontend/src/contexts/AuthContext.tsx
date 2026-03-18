import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import api from '../lib/api.ts';

interface User {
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

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadStorageData() {
            const storageUser = localStorage.getItem('@AutoStatus:user');

            if (storageUser) {
                setUser(JSON.parse(storageUser));
                try {
                    const response = await api.get('/v1/auth/me');
                    setUser(response.data.data);
                } catch (error) {
                    signOut();
                }
            }
            setLoading(false);
        }

        loadStorageData();
    }, []);

    const signIn = (user: User) => {
        setUser(user);
        localStorage.setItem('@AutoStatus:user', JSON.stringify(user));
    };

    const signOut = () => {
        localStorage.removeItem('@AutoStatus:user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ signed: !!user, user, loading, signIn, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
