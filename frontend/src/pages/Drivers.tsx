import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../lib/api.ts';
import { Users, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { Modal } from '../components/Modal.tsx';
import { Field } from '../components/Field.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { cnhCategories, date, formatCpf, formatPhone } from '../lib/format.ts';
import type { Company, Driver } from '../lib/format.ts';

const emptyForm = {
    company_id: '', name: '', cpf: '', cnh_number: '', cnh_category: 'B',
    cnh_expires_at: '', phone: '', active: true,
};

type CnhStatus = 'vencida' | 'vencendo' | 'valida';

function cnhStatus(d: Driver): CnhStatus {
    if (d.cnh_expired) return 'vencida';
    const days = (new Date(d.cnh_expires_at).getTime() - Date.now()) / 86_400_000;
    return days <= 30 ? 'vencendo' : 'valida';
}

function cnhSituation(d: Driver) {
    const status = cnhStatus(d);
    if (status === 'vencida') return <span className="badge badge-red">Vencida</span>;
    if (status === 'vencendo') return <span className="badge badge-orange">Vence em breve</span>;
    return <span className="badge badge-green">Válida</span>;
}

export function Drivers() {
    const toast = useToast();
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    // Filtro de CNH vem da URL (?cnh=vencida), para o alerta do Dashboard abrir a lista já filtrada.
    const [searchParams, setSearchParams] = useSearchParams();
    const cnhFilter = searchParams.get('cnh') ?? '';
    const setCnhFilter = (value: string) => setSearchParams(value ? { cnh: value } : {}, { replace: true });

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Driver | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    const loadData = useCallback(() =>
        Promise.all([api.get('/drivers'), api.get('/companies')])
            .then(([d, c]) => { setDrivers(d.data.data); setCompanies(c.data.data); })
            .catch((error) => toast.error(getErrorMessage(error, 'Erro ao carregar motoristas.')))
            .finally(() => setLoading(false)), [toast]);

    useEffect(() => { loadData(); }, [loadData]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        const digits = term.replace(/\D/g, '');
        return drivers.filter((d) =>
            (!term || d.name.toLowerCase().includes(term) || (digits && d.cpf.includes(digits)))
            && (!cnhFilter || cnhStatus(d) === cnhFilter));
    }, [drivers, search, cnhFilter]);

    function openCreate() {
        setEditing(null);
        setForm({ ...emptyForm, company_id: companies[0]?.id.toString() ?? '' });
        setErrors({});
        setModalOpen(true);
    }

    function openEdit(d: Driver) {
        setEditing(d);
        setForm({
            company_id: d.company_id.toString(), name: d.name, cpf: formatCpf(d.cpf), cnh_number: d.cnh_number,
            cnh_category: d.cnh_category, cnh_expires_at: d.cnh_expires_at, phone: formatPhone(d.phone ?? ''), active: d.active,
        });
        setErrors({});
        setModalOpen(true);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const payload = {
            name: form.name, cpf: form.cpf, cnh_number: form.cnh_number, cnh_category: form.cnh_category,
            cnh_expires_at: form.cnh_expires_at, phone: form.phone || null, active: form.active,
            ...(editing ? {} : { company_id: form.company_id ? Number(form.company_id) : null }),
        };

        try {
            if (editing) {
                const { data } = await api.put(`/drivers/${editing.id}`, payload);
                setDrivers((list) => list.map((d) => (d.id === editing.id ? data.data : d)));
                toast.success('Motorista atualizado com sucesso!');
            } else {
                const { data } = await api.post('/drivers', payload);
                setDrivers((list) => [...list, data.data].sort((a, b) => a.name.localeCompare(b.name)));
                toast.success('Motorista cadastrado com sucesso!');
                // Se a busca/filtro esconderiam o novo motorista, limpa para ele aparecer na lista.
                setSearch('');
                setCnhFilter('');
            }
            setModalOpen(false);
            loadData(); // sincroniza com o servidor (ex.: conta usada por mais de uma pessoa)
        } catch (error) {
            setErrors(getFieldErrors(error));
            toast.error(getErrorMessage(error, 'Erro ao salvar o motorista.'));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(d: Driver) {
        if (!confirm(`Excluir o motorista ${d.name}? Os veículos dele ficarão sem motorista.`)) return;
        try {
            await api.delete(`/drivers/${d.id}`);
            setDrivers((list) => list.filter((x) => x.id !== d.id));
            toast.success('Motorista excluído.');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao excluir o motorista.'));
        }
    }

    return (
        <div>
            <header className="page-header">
                <h1>Motoristas</h1>
                <button onClick={openCreate} className="btn-primary btn-inline"><Plus size={18} /> Novo Motorista</button>
            </header>

            <div className="toolbar">
                <div className="search-box">
                    <Search size={16} />
                    <input className="form-control" placeholder="Buscar por nome ou CPF" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="form-control" value={cnhFilter} onChange={(e) => setCnhFilter(e.target.value)} aria-label="Filtrar por situação da CNH">
                    <option value="">Todas as CNHs</option>
                    <option value="vencida">CNH vencida</option>
                    <option value="vencendo">Vence em até 30 dias</option>
                    <option value="valida">CNH válida</option>
                </select>
            </div>

            {loading ? (
                <p className="muted center">Carregando motoristas...</p>
            ) : filtered.length === 0 ? (
                <div className="card empty-state">
                    <Users size={48} />
                    <h3>{drivers.length === 0 ? 'Nenhum motorista cadastrado' : 'Nenhum motorista encontrado'}</h3>
                    <p className="muted">{drivers.length === 0 ? 'Clique em "Novo Motorista" para começar.' : 'Ajuste a busca ou o filtro de CNH.'}</p>
                </div>
            ) : (
                <div className="card table-wrapper">
                    <table className="table">
                        <thead>
                            <tr><th>Nome</th><th>CPF</th><th>CNH</th><th>Validade</th><th>Situação CNH</th><th>Telefone</th><th>Ativo</th><th></th></tr>
                        </thead>
                        <tbody>
                            {filtered.map((d) => (
                                <tr key={d.id}>
                                    <td><strong>{d.name}</strong></td>
                                    <td>{formatCpf(d.cpf)}</td>
                                    <td>{d.cnh_category}</td>
                                    <td>{date(d.cnh_expires_at)}</td>
                                    <td>{cnhSituation(d)}</td>
                                    <td>{d.phone ? formatPhone(d.phone) : <span className="muted">—</span>}</td>
                                    <td>{d.active ? 'Sim' : <span className="muted">Não</span>}</td>
                                    <td className="actions">
                                        <button className="icon-button" title="Editar" aria-label={`Editar ${d.name}`} onClick={() => openEdit(d)}><Pencil size={16} /></button>
                                        <button className="icon-button danger" title="Excluir" aria-label={`Excluir ${d.name}`} onClick={() => handleDelete(d)}><Trash2 size={16} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal title={editing ? `Editar ${editing.name}` : 'Cadastrar motorista'} open={modalOpen} onClose={() => setModalOpen(false)}>
                <form onSubmit={handleSubmit} className="form-grid">
                    {!editing && companies.length > 1 && (
                        <Field label="Empresa/Frota" error={errors.company_id} required>
                            <select className="form-control" value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value })}>
                                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </Field>
                    )}
                    <Field label="Nome completo" error={errors.name} required>
                        <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </Field>
                    <Field label="CPF" error={errors.cpf} required>
                        <input className="form-control" required placeholder="000.000.000-00" value={form.cpf} onChange={(e) => setForm({ ...form, cpf: formatCpf(e.target.value) })} />
                    </Field>
                    <Field label="Nº da CNH" error={errors.cnh_number} required>
                        <input className="form-control" required inputMode="numeric" maxLength={11} placeholder="11 dígitos" value={form.cnh_number}
                            onChange={(e) => setForm({ ...form, cnh_number: e.target.value.replace(/\D/g, '') })} />
                    </Field>
                    <Field label="Categoria" error={errors.cnh_category} required>
                        <select className="form-control" value={form.cnh_category} onChange={(e) => setForm({ ...form, cnh_category: e.target.value })}>
                            {cnhCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </Field>
                    <Field label="Validade da CNH" error={errors.cnh_expires_at} required>
                        <input className="form-control" required type="date" value={form.cnh_expires_at} onChange={(e) => setForm({ ...form, cnh_expires_at: e.target.value })} />
                    </Field>
                    <Field label="Telefone" error={errors.phone}>
                        <input className="form-control" placeholder="(11) 91234-5678" value={form.phone} onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })} />
                    </Field>
                    <label className="checkbox">
                        <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Motorista ativo
                    </label>
                    <div className="form-actions">
                        <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
                        <button type="submit" className="btn-primary btn-inline" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
