import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../lib/api.ts';
import { useToast } from '../contexts/ToastContext.tsx';
import { Building2, Save, Plus } from 'lucide-react';

import type { Company } from '../lib/format.ts';
import { formatDocument, formatPhone } from '../lib/format.ts';

export function Companies() {
    const toast = useToast();
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState<number | null>(null);

    // Default new company state
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    const [newName, setNewName] = useState('');

    useEffect(() => {
        loadCompanies();
    }, []);

    async function loadCompanies() {
        try {
            const response = await api.get('/companies');
            setCompanies(response.data.data);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao carregar empresas.'));
        } finally {
            setLoading(false);
        }
    }

    function handleChange(index: number, field: keyof Company, value: string) {
        const newCompanies = [...companies];
        newCompanies[index] = { ...newCompanies[index], [field]: value };
        setCompanies(newCompanies);
    }

    async function handleSave(index: number) {
        const company = companies[index];
        setSavingId(company.id);

        try {
            await api.put(`/companies/${company.id}`, {
                name: company.name,
                document: company.document,
                phone: company.phone,
                address: company.address,
                city: company.city,
                state: company.state
            });
            toast.success('Empresa atualizada com sucesso!');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao atualizar dados da empresa.'));
        } finally {
            setSavingId(null);
        }
    }

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        setFormLoading(true);

        try {
            const response = await api.post('/companies', {
                name: newName
            });

            setCompanies([response.data.data, ...companies]);
            setShowForm(false);
            setNewName('');
            toast.success('Nova empresa criada com sucesso!');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Erro ao criar nova empresa.'));
        } finally {
            setFormLoading(false);
        }
    }

    return (
        <div>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h1 style={{ fontSize: '1.8rem' }}>Minhas Empresas</h1>
                </div>

                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn-primary"
                    style={{ width: 'auto', padding: '0.6rem 1rem' }}
                >
                    {showForm ? 'Cancelar' : <><Plus size={18} /> Nova Empresa</>}
                </button>
            </header>

            {showForm && (
                <div className="card" style={{ marginBottom: '2rem', animation: 'fadeIn 0.3s' }}>
                    <h3>Cadastrar Nova Empresa</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>Você poderá preencher os demais dados (CNPJ, Endereço) após a criação.</p>

                    <form onSubmit={handleCreate} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                        <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                            <label>Razão Social / Nome</label>
                            <input required value={newName} onChange={e => setNewName(e.target.value)} className="form-control" placeholder="Ex: Nova Frota Filial LTDA" />
                        </div>
                        <button type="submit" className="btn-primary" disabled={formLoading} style={{ width: 'auto', padding: '0.8rem 1.5rem', height: '42px' }}>
                            {formLoading ? 'Salvando...' : 'Criar Empresa'}
                        </button>
                    </form>
                </div>
            )}

            {loading ? (
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Carregando dados...</p>
            ) : companies.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <Building2 size={48} style={{ color: 'var(--surface-border)', marginBottom: '1rem' }} />
                    <h3>Nenhuma empresa encontrada</h3>
                    <p style={{ color: 'var(--text-secondary)' }}>Você não possui vínculos empresariais ativos.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {companies.map((company, index) => (
                        <div key={company.id} className="card" style={{ animation: 'fadeIn 0.3s' }}>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
                                <Building2 size={20} />
                                {company.name}
                            </h3>

                            <form
                                onSubmit={(e) => { e.preventDefault(); handleSave(index); }}
                                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}
                            >
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Razão Social / Nome</label>
                                    <input required value={company.name || ''} onChange={e => handleChange(index, 'name', e.target.value)} className="form-control" placeholder="Minha Frota LTDA" />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>CNPJ / CPF</label>
                                    <input value={company.document || ''} onChange={e => handleChange(index, 'document', formatDocument(e.target.value))} className="form-control" placeholder="CPF ou CNPJ" />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Telefone</label>
                                    <input value={company.phone || ''} onChange={e => handleChange(index, 'phone', formatPhone(e.target.value))} className="form-control" placeholder="(00) 00000-0000" />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Endereço</label>
                                    <input value={company.address || ''} onChange={e => handleChange(index, 'address', e.target.value)} className="form-control" placeholder="Rua das Flores, 123" />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Cidade</label>
                                    <input value={company.city || ''} onChange={e => handleChange(index, 'city', e.target.value)} className="form-control" placeholder="São Paulo" />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Estado (UF)</label>
                                    <input value={company.state || ''} onChange={e => handleChange(index, 'state', e.target.value.toUpperCase())} maxLength={2} className="form-control" placeholder="SP" />
                                </div>

                                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-start' }}>
                                    <button type="submit" className="btn-primary" disabled={savingId === company.id} style={{ width: 'auto', padding: '0.8rem 1.5rem' }}>
                                        {savingId === company.id ? 'Salvando...' : <><Save size={18} /> Salvar Dados</>}
                                    </button>
                                </div>
                            </form>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
