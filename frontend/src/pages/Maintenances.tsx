import { useState, useEffect, useMemo } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../lib/api.ts';
import { Wrench, Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { Modal } from '../components/Modal.tsx';
import { Field } from '../components/Field.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { commonServices, date, formatMoneyInput, km, maintenanceStatusLabel, maintenanceTypeLabel, money, parseMoneyInput, remainingKmInfo } from '../lib/format.ts';
import type { Maintenance, Vehicle } from '../lib/format.ts';

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
    vehicle_id: '', type: 'preventiva', description: '', scheduled_at: today(),
    completed_at: '', cost: '', mileage: '', next_mileage: '', status: 'agendada',
};

export function Maintenances() {
    const toast = useToast();
    const [items, setItems] = useState<Maintenance[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [vehicleFilter, setVehicleFilter] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Maintenance | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { loadData(); }, []);

    async function loadData() {
        try {
            const [m, v] = await Promise.all([api.get('/maintenances'), api.get('/vehicles')]);
            setItems(m.data.data);
            setVehicles(v.data.data);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao carregar manutenções.'));
        } finally {
            setLoading(false);
        }
    }

    const filtered = useMemo(() => items.filter((m) =>
        (!statusFilter || m.status === statusFilter) && (!vehicleFilter || m.vehicle_id === Number(vehicleFilter))
    ), [items, statusFilter, vehicleFilter]);

    // Sugestões: serviços comuns + descrições já usadas (sem repetir maiúsculas/minúsculas),
    // para evitar "Troca de óleo" e "troca de oleo" como registros diferentes.
    const serviceOptions = useMemo(() => {
        const seen = new Map<string, string>();
        [...commonServices, ...items.map((m) => m.description)].forEach((d) => {
            const key = d.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (key && !seen.has(key)) seen.set(key, d.trim());
        });
        return [...seen.values()].sort((a, b) => a.localeCompare(b));
    }, [items]);

    // Só o registro mais recente de cada serviço em cada veículo mostra "faltam X km".
    const latestIds = useMemo(() => {
        const seen = new Set<string>();
        const ids = new Set<number>();
        [...items].sort((a, b) => b.id - a.id).forEach((m) => {
            const key = `${m.vehicle_id}|${m.description.trim().toLowerCase()}`;
            if (!seen.has(key)) { seen.add(key); ids.add(m.id); }
        });
        return ids;
    }, [items]);

    const totalCost = filtered.filter((m) => m.status === 'concluida').reduce((s, m) => s + m.cost, 0);

    function openCreate() {
        setEditing(null);
        setForm({ ...emptyForm, vehicle_id: vehicleFilter || (vehicles[0]?.id.toString() ?? ''), scheduled_at: today() });
        setErrors({});
        setModalOpen(true);
    }

    function openEdit(m: Maintenance) {
        setEditing(m);
        setForm({
            vehicle_id: m.vehicle_id.toString(), type: m.type, description: m.description,
            scheduled_at: m.scheduled_at, completed_at: m.completed_at ?? '', cost: m.cost ? formatMoneyInput(m.cost.toFixed(2)) : '',
            mileage: m.mileage?.toString() ?? '', next_mileage: m.next_mileage?.toString() ?? '', status: m.status,
        });
        setErrors({});
        setModalOpen(true);
    }

    const set = (field: keyof typeof emptyForm) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [field]: e.target.value });

    // Atualiza também o veículo na lista local (o status dele muda junto com a manutenção).
    async function refreshVehicles() {
        const { data } = await api.get('/vehicles');
        setVehicles(data.data);
    }

    async function save(target: Maintenance | null, payload: Record<string, unknown>, successMsg: string) {
        if (target) {
            const { data } = await api.put(`/maintenances/${target.id}`, payload);
            setItems(items.map((m) => (m.id === target.id ? data.data : m)));
        } else {
            const { data } = await api.post('/maintenances', payload);
            setItems([data.data, ...items]);
        }
        toast.success(successMsg);
        refreshVehicles();
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const payload = {
            type: form.type, description: form.description, scheduled_at: form.scheduled_at,
            completed_at: form.completed_at || null, cost: parseMoneyInput(form.cost),
            mileage: form.mileage ? Number(form.mileage) : null,
            next_mileage: form.next_mileage ? Number(form.next_mileage) : null, status: form.status,
            ...(editing ? {} : { vehicle_id: Number(form.vehicle_id) }),
        };
        try {
            await save(editing, payload, editing ? 'Manutenção atualizada!' : 'Manutenção registrada!');
            setModalOpen(false);
        } catch (error) {
            setErrors(getFieldErrors(error));
            toast.error(getErrorMessage(error, 'Erro ao salvar a manutenção.'));
        } finally {
            setSaving(false);
        }
    }

    async function handleComplete(m: Maintenance) {
        if (!confirm(`Concluir a manutenção "${m.description}" do veículo ${m.vehicle?.plate}?`)) return;
        try {
            await save(m, { status: 'concluida' }, 'Manutenção concluída.');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao concluir a manutenção.'));
        }
    }

    async function handleDelete(m: Maintenance) {
        if (!confirm('Excluir este registro de manutenção?')) return;
        try {
            await api.delete(`/maintenances/${m.id}`);
            setItems(items.filter((x) => x.id !== m.id));
            toast.success('Manutenção excluída.');
            refreshVehicles();
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao excluir a manutenção.'));
        }
    }

    return (
        <div>
            <header className="page-header">
                <h1>Manutenções</h1>
                <button onClick={openCreate} className="btn-primary btn-inline" disabled={vehicles.length === 0}
                    title={vehicles.length === 0 ? 'Cadastre um veículo primeiro' : undefined}>
                    <Plus size={18} /> Nova Manutenção
                </button>
            </header>

            <div className="toolbar">
                <select className="form-control" value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} aria-label="Filtrar por veículo">
                    <option value="">Todos os veículos</option>
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>)}
                </select>
                <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por status">
                    <option value="">Todos os status</option>
                    {Object.entries(maintenanceStatusLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <span className="muted toolbar-info">Custo concluído: <strong>{money(totalCost)}</strong></span>
            </div>

            {loading ? (
                <p className="muted center">Carregando manutenções...</p>
            ) : filtered.length === 0 ? (
                <div className="card empty-state">
                    <Wrench size={48} />
                    <h3>Nenhuma manutenção encontrada</h3>
                    <p className="muted">{vehicles.length === 0 ? 'Cadastre um veículo para registrar manutenções.' : 'Clique em "Nova Manutenção" para registrar.'}</p>
                </div>
            ) : (
                <div className="card table-wrapper">
                    <table className="table">
                        <thead>
                            <tr><th>Data</th><th>Veículo</th><th>Tipo</th><th>Descrição</th><th>Custo</th><th>Status</th><th></th></tr>
                        </thead>
                        <tbody>
                            {filtered.map((m) => (
                                <tr key={m.id}>
                                    <td>{date(m.scheduled_at)}{m.completed_at && <div className="muted small">concluída {date(m.completed_at)}</div>}</td>
                                    <td><strong className="plate">{m.vehicle?.plate}</strong><div className="muted small">{m.vehicle?.brand} {m.vehicle?.model}</div></td>
                                    <td>{maintenanceTypeLabel[m.type] ?? m.type}</td>
                                    <td>
                                        {m.description}
                                        {m.next_mileage !== null && (
                                            <div className="small muted">
                                                Próxima: {km(m.next_mileage)}
                                                {latestIds.has(m.id) && m.status === 'concluida' && m.remaining_km !== null && (
                                                    <> · <span className={`badge badge-${remainingKmInfo(m.remaining_km).color}`}>{remainingKmInfo(m.remaining_km).text}</span></>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                    <td>{money(m.cost)}</td>
                                    <td><StatusBadge status={m.status} /></td>
                                    <td className="actions">
                                        {(m.status === 'agendada' || m.status === 'em_andamento') && (
                                            <button className="icon-button success" title="Concluir" aria-label="Concluir manutenção" onClick={() => handleComplete(m)}><CheckCircle2 size={16} /></button>
                                        )}
                                        <button className="icon-button" title="Editar" aria-label="Editar manutenção" onClick={() => openEdit(m)}><Pencil size={16} /></button>
                                        <button className="icon-button danger" title="Excluir" aria-label="Excluir manutenção" onClick={() => handleDelete(m)}><Trash2 size={16} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal title={editing ? 'Editar manutenção' : 'Registrar manutenção'} open={modalOpen} onClose={() => setModalOpen(false)}>
                <form onSubmit={handleSubmit} className="form-grid">
                    <Field label="Veículo" error={errors.vehicle_id} required>
                        <select className="form-control" value={form.vehicle_id} onChange={set('vehicle_id')} disabled={!!editing}>
                            {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>)}
                        </select>
                    </Field>
                    <Field label="Tipo" error={errors.type} required>
                        <select className="form-control" value={form.type} onChange={set('type')}>
                            {Object.entries(maintenanceTypeLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                    </Field>
                    <div className="span-2">
                        <Field label="Descrição do serviço" error={errors.description} required>
                            <input className="form-control" required list="servicos" maxLength={500} placeholder="Escolha da lista ou digite" value={form.description} onChange={set('description')} />
                            <datalist id="servicos">
                                {serviceOptions.map((s) => <option key={s} value={s} />)}
                            </datalist>
                        </Field>
                    </div>
                    <Field label="Data agendada" error={errors.scheduled_at} required>
                        <input className="form-control" required type="date" value={form.scheduled_at} onChange={set('scheduled_at')} />
                    </Field>
                    <Field label="Status" error={errors.status}>
                        <select className="form-control" value={form.status} onChange={set('status')}>
                            {Object.entries(maintenanceStatusLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                    </Field>
                    {form.status === 'concluida' && (
                        <Field label="Data de conclusão" error={errors.completed_at}>
                            <input className="form-control" type="date" value={form.completed_at} onChange={set('completed_at')} />
                        </Field>
                    )}
                    <Field label="Custo (R$)" error={errors.cost}>
                        <input className="form-control" inputMode="numeric" placeholder="0,00" value={form.cost}
                            onChange={(e) => setForm({ ...form, cost: formatMoneyInput(e.target.value) })} />
                    </Field>
                    <Field label="Km no serviço" error={errors.mileage}>
                        <input className="form-control" type="number" min={0} value={form.mileage} onChange={set('mileage')} />
                    </Field>
                    <Field label="Repetir com (km)" error={errors.next_mileage}>
                        <input className="form-control" type="number" min={0} placeholder="Ex.: próxima troca de óleo" value={form.next_mileage} onChange={set('next_mileage')} />
                    </Field>
                    <p className="muted small span-2">Ao marcar como <strong>Em andamento</strong> o veículo fica “Em manutenção”; ao <strong>concluir</strong>, ele volta a ficar disponível.</p>
                    <div className="form-actions">
                        <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
                        <button type="submit" className="btn-primary btn-inline" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
