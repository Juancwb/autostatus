import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CarFront, Users, Wrench, Wallet, AlertTriangle, Gauge } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { date, km, money, remainingKmInfo, vehicleStatusLabel } from '../lib/format.ts';
import type { Maintenance } from '../lib/format.ts';

interface KmDue {
    id: number;
    description: string;
    next_mileage: number;
    remaining_km: number;
    vehicle: { id: number; plate: string; model: string };
}

interface DashboardData {
    vehicles: { total: number; by_status: Record<string, number> };
    drivers: { active: number; cnh_expired: number; cnh_expiring: number };
    maintenances: { open: number; cost_month: number; upcoming: Maintenance[]; km_due: KmDue[] };
}

export function Dashboard() {
    const { user } = useAuth();
    const toast = useToast();
    const [data, setData] = useState<DashboardData | null>(null);

    useEffect(() => {
        api.get('/dashboard')
            .then((r) => setData(r.data.data))
            .catch((e) => toast.error(getErrorMessage(e, 'Erro ao carregar o painel.')));
    }, [toast]);

    if (!data) return <p className="muted center">Carregando painel...</p>;

    const { vehicles, drivers, maintenances } = data;
    const statusColors: Record<string, string> = { disponivel: 'green', em_uso: 'blue', manutencao: 'orange', inativo: 'gray' };

    return (
        <div>
            <header className="page-header">
                <div>
                    <h1>Olá, {user?.name.split(' ')[0]}!</h1>
                    <p className="muted">Resumo da sua frota hoje.</p>
                </div>
            </header>

            <div className="stats-grid">
                <Link to="/vehicles" className="card stat-card">
                    <CarFront size={22} className="stat-icon" />
                    <span className="stat-label">Veículos</span>
                    <strong className="stat-value">{vehicles.total}</strong>
                    <span className="muted small">{vehicles.by_status.disponivel} disponíveis</span>
                </Link>
                <Link to="/drivers" className="card stat-card">
                    <Users size={22} className="stat-icon" />
                    <span className="stat-label">Motoristas ativos</span>
                    <strong className="stat-value">{drivers.active}</strong>
                    <span className="muted small">{drivers.cnh_expiring} CNH vencendo em 30 dias</span>
                </Link>
                <Link to="/maintenances" className="card stat-card">
                    <Wrench size={22} className="stat-icon" />
                    <span className="stat-label">Manutenções abertas</span>
                    <strong className="stat-value">{maintenances.open}</strong>
                    <span className="muted small">agendadas ou em andamento</span>
                </Link>
                <div className="card stat-card">
                    <Wallet size={22} className="stat-icon" />
                    <span className="stat-label">Gasto no mês</span>
                    <strong className="stat-value">{money(maintenances.cost_month)}</strong>
                    <span className="muted small">manutenções concluídas</span>
                </div>
            </div>

            {drivers.cnh_expired > 0 && (
                <div className="alert-warning">
                    <AlertTriangle size={18} />
                    <span>{drivers.cnh_expired} motorista(s) com CNH vencida. <Link to="/drivers?cnh=vencida">Ver motoristas</Link></span>
                </div>
            )}

            {maintenances.km_due.length > 0 && (
                <div className="card km-due">
                    <h3 className="card-title"><Gauge size={18} /> Manutenções por quilometragem</h3>
                    <ul className="upcoming-list">
                        {maintenances.km_due.map((m) => {
                            const info = remainingKmInfo(m.remaining_km);
                            return (
                                <li key={m.id}>
                                    <div>
                                        <strong className="plate">{m.vehicle.plate}</strong> <span className="muted">· {m.vehicle.model}</span>
                                        <div className="small">{m.description} — próxima com {km(m.next_mileage)}</div>
                                    </div>
                                    <span className={`badge badge-${info.color}`}>{info.text}</span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            <div className="dashboard-columns">
                <div className="card">
                    <h3 className="card-title">Status da frota</h3>
                    {vehicles.total === 0 ? (
                        <p className="muted">Nenhum veículo cadastrado. <Link to="/vehicles">Cadastrar agora</Link></p>
                    ) : (
                        <div className="status-bars">
                            {Object.entries(vehicles.by_status).map(([status, count]) => (
                                <div key={status} className="status-bar-row">
                                    <span>{vehicleStatusLabel[status]}</span>
                                    <div className="status-bar"><div className={`status-bar-fill fill-${statusColors[status]}`} style={{ width: `${(count / vehicles.total) * 100}%` }} /></div>
                                    <strong>{count}</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="card">
                    <h3 className="card-title">Próximas manutenções</h3>
                    {maintenances.upcoming.length === 0 ? (
                        <p className="muted">Nenhuma manutenção pendente.</p>
                    ) : (
                        <ul className="upcoming-list">
                            {maintenances.upcoming.map((m) => (
                                <li key={m.id}>
                                    <div>
                                        <strong className="plate">{m.vehicle?.plate}</strong> <span className="muted">· {date(m.scheduled_at)}</span>
                                        <div className="small">{m.description}</div>
                                    </div>
                                    <StatusBadge status={m.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}
