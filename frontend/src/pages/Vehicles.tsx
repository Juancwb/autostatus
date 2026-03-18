import { useState, useEffect } from 'react';
import api from '../lib/api.ts';
import { CarFront, Plus, Trash2 } from 'lucide-react';

interface Company {
    id: number;
    name: string;
}

interface Vehicle {
    id: number;
    company_id: number;
    plate: string;
    brand: string;
    model: string;
    year: number;
    color: string | null;
    company?: Company;
}

export function Vehicles() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);

    // Form state
    const [showForm, setShowForm] = useState(false);
    const [companyId, setCompanyId] = useState('');
    const [plate, setPlate] = useState('');
    const [brand, setBrand] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState('');
    const [color, setColor] = useState('');
    const [formLoading, setFormLoading] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        try {
            const [vehiclesRes, companiesRes] = await Promise.all([
                api.get('/v1/vehicles'),
                api.get('/v1/companies')
            ]);
            setVehicles(vehiclesRes.data.data);
            setCompanies(companiesRes.data.data);

            if (companiesRes.data.data.length > 0) {
                setCompanyId(companiesRes.data.data[0].id.toString());
            }
        } catch (error) {
            console.error('Erro ao buscar dados', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: number) {
        if (!confirm('Tem certeza que deseja apagar este veículo?')) return;

        try {
            await api.delete(`/v1/vehicles/${id}`);
            setVehicles(vehicles.filter(v => v.id !== id));
        } catch (error) {
            alert('Erro ao excluir veículo');
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setFormLoading(true);

        try {
            const response = await api.post('/v1/vehicles', {
                company_id: companyId ? parseInt(companyId) : null,
                plate,
                brand,
                model,
                year: parseInt(year),
                color
            });

            setVehicles([response.data.data, ...vehicles]);
            setShowForm(false);
            // Reset form
            setPlate(''); setBrand(''); setModel(''); setYear(''); setColor('');
        } catch (error: any) {
            alert(error.response?.data?.message || 'Erro ao cadastrar veículo');
        } finally {
            setFormLoading(false);
        }
    }

    return (
        <div>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h1 style={{ fontSize: '1.8rem' }}>Frota de Veículos</h1>
                </div>

                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn-primary"
                    style={{ width: 'auto', padding: '0.6rem 1rem' }}
                >
                    {showForm ? 'Cancelar' : <><Plus size={18} /> Novo Veículo</>}
                </button>
            </header>

            {showForm && (
                <div className="card" style={{ marginBottom: '2rem', animation: 'fadeIn 0.3s' }}>
                    <h3>Cadastrar Novo Veículo</h3>
                    <form onSubmit={handleSubmit} style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        {companies.length > 1 && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Empresa/Frota</label>
                                <select
                                    className="form-control"
                                    value={companyId}
                                    onChange={e => setCompanyId(e.target.value)}
                                    required
                                >
                                    {companies.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Placa</label>
                            <input required value={plate} onChange={e => setPlate(e.target.value.toUpperCase())} maxLength={10} className="form-control" placeholder="ABC-1234" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Marca</label>
                            <input required value={brand} onChange={e => setBrand(e.target.value)} className="form-control" placeholder="Toyota" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Modelo</label>
                            <input required value={model} onChange={e => setModel(e.target.value)} className="form-control" placeholder="Corolla" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Ano</label>
                            <input required type="number" value={year} onChange={e => setYear(e.target.value)} className="form-control" placeholder="2024" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Cor</label>
                            <input value={color} onChange={e => setColor(e.target.value)} className="form-control" placeholder="Prata (Opcional)" />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', paddingTop: companies.length > 1 ? '0' : '1.5rem' }}>
                            <button type="submit" className="btn-primary" disabled={formLoading} style={{ height: '42px' }}>
                                {formLoading ? 'Salvando...' : 'Salvar Veículo'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {loading ? (
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Carregando veículos...</p>
            ) : vehicles.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <CarFront size={48} style={{ color: 'var(--surface-border)', marginBottom: '1rem' }} />
                    <h3>Nenhum veículo encontrado</h3>
                    <p style={{ color: 'var(--text-secondary)' }}>Sua frota ainda não possui veículos cadastrados.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {vehicles.map(vehicle => (
                        <div key={vehicle.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h3 style={{ fontSize: '1.2rem', color: 'var(--primary-color)' }}>{vehicle.plate}</h3>
                                    <p style={{ fontWeight: 600 }}>{vehicle.brand} {vehicle.model}</p>
                                </div>
                                <button
                                    onClick={() => handleDelete(vehicle.id)}
                                    style={{ background: 'transparent', border: 'none', color: 'var(--error-color)', cursor: 'pointer', padding: '0.2rem' }}
                                    title="Excluir"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <span>📅 {vehicle.year}</span>
                                    {vehicle.color && <span>🎨 {vehicle.color}</span>}
                                </div>
                                {vehicle.company && (
                                    <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                                        🏢 Frota: {vehicle.company.name}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
