import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import api, { ensureCsrfCookie, getErrorMessage } from '../lib/api.ts';
import { LogIn, AlertCircle } from 'lucide-react';

export function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signIn } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!email || !password) {
            setError('Preencha os campos obrigatórios.');
            return;
        }

        try {
            setLoading(true);
            setError('');

            // Inicializa o CSRF Cookie do Laravel Sanctum
            await ensureCsrfCookie();

            const response = await api.post('/auth/login', { email, password });

            signIn(response.data.data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(getErrorMessage(err, 'Não foi possível concluir. Tente novamente.'));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>AutoStatus Login</h2>
                <p className="subtitle">Acesse sua conta para continuar</p>

                {error && (
                    <div className="error-message">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="email">E-mail</label>
                        <input
                            id="email"
                            type="email"
                            className="form-control"
                            placeholder="seu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                            autoComplete="email"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Senha</label>
                        <input
                            id="password"
                            type="password"
                            className="form-control"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            autoComplete="current-password"
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Entrando...' : (
                            <>
                                Entrar <LogIn size={18} />
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-links">
                    <p>
                        Ainda não tem uma conta? <Link to="/register">Crie agora</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
