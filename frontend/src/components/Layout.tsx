import { useAuth } from '../contexts/AuthContext.tsx';
import api from '../lib/api.ts';
import { LogOut, CarFront, LayoutDashboard, Menu, Building2 } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import type { ReactNode } from 'react';

export function Layout({ children }: { children: ReactNode }) {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    async function handleSignOut() {
        try {
            await api.post('/v1/auth/logout');
        } catch (error) {
            console.error('Erro ao deslogar no servidor', error);
        } finally {
            signOut();
            navigate('/login');
        }
    }

    const isActive = (path: string) => location.pathname === path;

    return (
        <div className="layout-wrapper">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <CarFront size={28} className="brand-icon" />
                    <h2>AutoStatus</h2>
                </div>

                <nav className="sidebar-nav">
                    <Link to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
                        <LayoutDashboard size={20} />
                        Dashboard
                    </Link>
                    <Link to="/vehicles" className={`nav-item ${isActive('/vehicles') ? 'active' : ''}`}>
                        <CarFront size={20} />
                        Minha Frota
                    </Link>
                    <Link to="/companies" className={`nav-item ${isActive('/companies') ? 'active' : ''}`}>
                        <Building2 size={20} />
                        Minhas Empresas
                    </Link>
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <p className="user-name">{user?.name} {user?.is_admin && <span className="admin-badge">ADMIN</span>}</p>
                        <p className="user-email">{user?.email}</p>
                    </div>
                    <button onClick={handleSignOut} className="logout-button">
                        <LogOut size={18} />
                        Sair
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="main-content">
                <header className="topbar">
                    <button className="mobile-toggle">
                        <Menu size={24} />
                    </button>
                    <div className="topbar-right">
                        <span>Painel Administrativo</span>
                    </div>
                </header>

                <main className="content">
                    {children}
                </main>
            </div>
        </div>
    );
}
