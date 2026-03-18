import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import api from '../lib/api.ts';
import { UserPlus, AlertCircle } from 'lucide-react';

export function Register() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signIn } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!name || !email || !password || !passwordConfirmation) {
            setError('Por favor, preencha todos os campos.');
            return;
        }

        if (password !== passwordConfirmation) {
            setError('As senhas não coincidem.');
            return;
        }

        try {
            setLoading(true);
            setError('');

            const response = await api.post('/v1/auth/register', {
                name,
                email,
                password,
                password_confirmation: passwordConfirmation
            });

            signIn(response.data.data.user);
            navigate('/dashboard');
        } catch (err: any) {
            if (err.response?.data?.errors) {
                const firstError = Object.values(err.response.data.errors)[0] as string[];
                setError(firstError[0] || 'Erro de validação');
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError('Erro ao realizar cadastro. Tente novamente mais tarde.');
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>Criar Conta</h2>
                <p className="subtitle">Junte-se ao AutoStatus hoje mesmo</p>

                {error && (
                    <div className="error-message">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="name">Nome Completo</label>
                        <input
                            id="name"
                            type="text"
                            className="form-control"
                            placeholder="Seu nome"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            disabled={loading}
                            autoComplete="name"
                        />
                    </div>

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
                            placeholder="Mínimo 8 caracteres"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            autoComplete="new-password"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password_confirmation">Confirmar Senha</label>
                        <input
                            id="password_confirmation"
                            type="password"
                            className="form-control"
                            placeholder="Repita sua senha"
                            value={passwordConfirmation}
                            onChange={(e) => setPasswordConfirmation(e.target.value)}
                            disabled={loading}
                            autoComplete="new-password"
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Cadastrando...' : (
                            <>
                                Cadastrar <UserPlus size={18} />
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-links">
                    <p>
                        Já tem uma conta? <Link to="/login">Faça login</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
