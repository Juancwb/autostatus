import { useState, useEffect, useMemo } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../lib/api.ts';
import { CarFront, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { Modal } from '../components/Modal.tsx';
import { Field } from '../components/Field.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { km, vehicleStatusLabel } from '../lib/format.ts';
import type { Company, Driver, Vehicle } from '../lib/format.ts';

const emptyForm = {
    company_id: '', plate: '', brand: '', model: '', year: '', color: '',
    mileage: '0', status: 'disponivel', driver_id: '',
};

export function Vehicles() {
    const toast = useToast();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Vehicle | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { loadData(); }, []);

    async function loadData() {
        try {
            const [v, c, d] = await Promise.all([api.get('/vehicles'), api.get('/companies'), api.get('/drivers')]);
            setVehicles(v.data.data);
            setCompanies(c.data.data);
            setDrivers(d.data.data);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao carregar a frota.'));
        } finally {
            setLoading(false);
        }
    }

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        return vehicles.filter((v) =>
            (!statusFilter || v.status === statusFilter) &&
            (!term || `${v.plate} ${v.brand} ${v.model}`.toLowerCase().includes(term))
        );
    }, [vehicles, statusFilter, search]);

    const selectedCompanyId = Number(form.company_id || editing?.company_id || companies[0]?.id);
    const availableDrivers = drivers.filter((d) => d.company_id === selectedCompanyId && d.active && !d.cnh_expired);

    function openCreate() {
        setEditing(null);
        setForm({ ...emptyForm, company_id: companies[0]?.id.toString() ?? '' });
        setErrors({});
        setModalOpen(true);
    }

    function openEdit(v: Vehicle) {
        setEditing(v);
        setForm({
            company_id: v.company_id.toString(), plate: v.plate, brand: v.brand, model: v.model,
            year: v.year.toString(), color: v.color ?? '', mileage: v.mileage.toString(),
            status: v.status, driver_id: v.driver_id?.toString() ?? '',
        });
        setErrors({});
        setModalOpen(true);
    }

    const set = (field: keyof typeof emptyForm) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [field]: e.target.value });

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setErrors({});

        const payload = {
            plate: form.plate, brand: form.brand, model: form.model,
            year: Number(form.year), color: form.color || null,
            mileage: Number(form.mileage || 0), status: form.status,
            driver_id: form.driver_id ? Number(form.driver_id) : null,
            ...(editing ? {} : { company_id: form.company_id ? Number(form.company_id) : null }),
        };

        try {
            if (editing) {
                const { data } = await api.put(`/vehicles/${editing.id}`, payload);
                setVehicles(vehicles.map((v) => (v.id === editing.id ? data.data : v)));
                toast.success('Veículo atualizado com sucesso!');
            } else {
                const { data } = await api.post('/vehicles', payload);
                setVehicles([data.data, ...vehicles]);
                toast.success('Veículo cadastrado com sucesso!');
            }
            setModalOpen(false);
        } catch (error) {
            setErrors(getFieldErrors(error));
            toast.error(getErrorMessage(error, 'Erro ao salvar o veículo.'));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(v: Vehicle) {
        if (!confirm(`Excluir o veículo ${v.plate}? O histórico de manutenções dele também será apagado.`)) return;
        try {
            await api.delete(`/vehicles/${v.id}`);
            setVehicles(vehicles.filter((x) => x.id !== v.id));
            toast.success('Veículo excluído.');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao excluir o veículo.'));
        }
    }

    return (
        <div>
            <header className="page-header">
                <h1>Frota de Veículos</h1>
                <button onClick={openCreate} className="btn-primary btn-inline"><Plus size={18} /> Novo Veículo</button>
            </header>

            <div className="toolbar">
                <div className="search-box">
                    <Search size={16} />
                    <input className="form-control" placeholder="Buscar por placa, marca ou modelo" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por status">
                    <option value="">Todos os status</option>
                    {Object.entries(vehicleStatusLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
            </div>

            {loading ? (
                <p className="muted center">Carregando veículos...</p>
            ) : filtered.length === 0 ? (
                <div className="card empty-state">
                    <CarFront size={48} />
                    <h3>{vehicles.length === 0 ? 'Nenhum veículo cadastrado' : 'Nenhum veículo encontrado'}</h3>
                    <p className="muted">{vehicles.length === 0 ? 'Clique em "Novo Veículo" para começar.' : 'Ajuste a busca ou o filtro.'}</p>
                </div>
            ) : (
                <div className="card table-wrapper">
                    <table className="table">
                        <thead>
                            <tr><th>Placa</th><th>Veículo</th><th>Ano</th><th>Km</th><th>Motorista</th><th>Status</th><th></th></tr>
                        </thead>
                        <tbody>
                            {filtered.map((v) => (
                                <tr key={v.id}>
                                    <td><strong className="plate">{v.plate}</strong></td>
                                    <td>{v.brand} {v.model}{v.color && <span className="muted"> · {v.color}</span>}
                                        {companies.length > 1 && v.company && <div className="muted small">{v.company.name}</div>}</td>
                                    <td>{v.year}</td>
                                    <td>{km(v.mileage)}</td>
                                    <td>{v.driver?.name ?? <span className="muted">—</span>}</td>
                                    <td><StatusBadge status={v.status} /></td>
                                    <td className="actions">
                                        <button className="icon-button" title="Editar" aria-label={`Editar ${v.plate}`} onClick={() => openEdit(v)}><Pencil size={16} /></button>
                                        <button className="icon-button danger" title="Excluir" aria-label={`Excluir ${v.plate}`} onClick={() => handleDelete(v)}><Trash2 size={16} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal title={editing ? `Editar veículo ${editing.plate}` : 'Cadastrar veículo'} open={modalOpen} onClose={() => setModalOpen(false)}>
                <form onSubmit={handleSubmit} className="form-grid">
                    {!editing && companies.length > 1 && (
                        <Field label="Empresa/Frota" error={errors.company_id} required>
                            <select className="form-control" value={form.company_id} onChange={set('company_id')}>
                                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </Field>
                    )}
                    <Field label="Placa" error={errors.plate} required>
                        <input className="form-control" required maxLength={8} placeholder="ABC1D23" value={form.plate}
                            onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase() })} />
                    </Field>
                    <Field label="Marca" error={errors.brand} required>
                        <input className="form-control" required placeholder="Fiat" value={form.brand} onChange={set('brand')} />
                    </Field>
                    <Field label="Modelo" error={errors.model} required>
                        <input className="form-control" required placeholder="Strada" value={form.model} onChange={set('model')} />
                    </Field>
                    <Field label="Ano" error={errors.year} required>
                        <input className="form-control" required type="number" min={1950} max={new Date().getFullYear() + 1} placeholder="2024" value={form.year} onChange={set('year')} />
                    </Field>
                    <Field label="Cor" error={errors.color}>
                        <input className="form-control" placeholder="Branco" value={form.color} onChange={set('color')} />
                    </Field>
                    <Field label="Quilometragem" error={errors.mileage}>
                        <input className="form-control" type="number" min={0} value={form.mileage} onChange={set('mileage')} />
                    </Field>
                    <Field label="Status" error={errors.status}>
                        <select className="form-control" value={form.status} onChange={set('status')}>
                            {Object.entries(vehicleStatusLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                    </Field>
                    <Field label="Motorista responsável" error={errors.driver_id}>
                        <select className="form-control" value={form.driver_id} onChange={set('driver_id')}>
                            <option value="">Sem motorista</option>
                            {availableDrivers.map((d) => <option key={d.id} value={d.id}>{d.name} (CNH {d.cnh_category})</option>)}
                            {editing?.driver && !availableDrivers.some((d) => d.id === editing.driver_id) &&
                                <option value={editing.driver.id}>{editing.driver.name}</option>}
                        </select>
                    </Field>
                    <div className="form-actions">
                        <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
                        <button type="submit" className="btn-primary btn-inline" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
