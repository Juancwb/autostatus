export const vehicleStatusLabel: Record<string, string> = {
    disponivel: 'Disponível',
    em_uso: 'Em uso',
    manutencao: 'Em manutenção',
    inativo: 'Inativo',
};

export const maintenanceStatusLabel: Record<string, string> = {
    agendada: 'Agendada',
    em_andamento: 'Em andamento',
    concluida: 'Concluída',
    cancelada: 'Cancelada',
};

export const maintenanceTypeLabel: Record<string, string> = {
    preventiva: 'Preventiva',
    corretiva: 'Corretiva',
};

export const cnhCategories = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

export const money = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const km = (v: number) => `${v.toLocaleString('pt-BR')} km`;

/** "2026-12-07" -> "07/12/2026" (sem problema de fuso horário). */
export const date = (iso: string | null) => {
    if (!iso) return '—';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
};

export const formatCpf = (v: string) =>
    v.replace(/\D/g, '').slice(0, 11)
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

export const formatPhone = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').replace(/-$/, '');
    return d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
};

export interface Company {
    id: number;
    name: string;
    document: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    vehicles_count?: number;
    drivers_count?: number;
}

export interface Driver {
    id: number;
    company_id: number;
    name: string;
    cpf: string;
    cnh_number: string;
    cnh_category: string;
    cnh_expires_at: string;
    cnh_expired: boolean;
    phone: string | null;
    active: boolean;
    company?: Company;
}

export interface Vehicle {
    id: number;
    company_id: number;
    driver_id: number | null;
    plate: string;
    brand: string;
    model: string;
    year: number;
    color: string | null;
    status: string;
    mileage: number;
    company?: Company;
    driver?: Driver | null;
}

export interface Maintenance {
    id: number;
    vehicle_id: number;
    type: string;
    description: string;
    scheduled_at: string;
    completed_at: string | null;
    cost: number;
    mileage: number | null;
    status: string;
    vehicle?: Vehicle;
}
