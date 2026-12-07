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

/** CPF (11 dígitos) ou CNPJ (14 dígitos), conforme o tamanho digitado. */
export const formatDocument = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 14);
    if (d.length <= 11) return formatCpf(d);
    return d.replace(/(\d{2})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1/$2')
        .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
};

/** Máscara monetária: os dígitos digitados entram pelos centavos ("12345" -> "123,45"). */
export const formatMoneyInput = (v: string) => {
    const d = v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
    if (!d) return '';
    const cents = d.padStart(3, '0');
    const int = Number(cents.slice(0, -2)).toLocaleString('pt-BR');
    return `${int},${cents.slice(-2)}`;
};

/** "1.234,56" -> 1234.56 */
export const parseMoneyInput = (v: string) => (v ? Number(v.replace(/\./g, '').replace(',', '.')) : 0);

/** Serviços mais comuns, sugeridos no campo de descrição da manutenção. */
export const commonServices = [
    'Troca de óleo e filtros', 'Revisão preventiva', 'Alinhamento e balanceamento', 'Troca de pneus',
    'Troca de pastilhas de freio', 'Troca de correia dentada', 'Troca de bateria', 'Revisão do ar-condicionado',
    'Troca de embreagem', 'Reparo elétrico', 'Reparo de suspensão', 'Funilaria e pintura',
];

/** Texto e cor do lembrete de manutenção por km. */
export const remainingKmInfo = (remaining: number) =>
    remaining <= 0
        ? { text: `passou ${km(-remaining)}`, color: 'red' }
        : { text: `faltam ${km(remaining)}`, color: remaining <= 1000 ? 'orange' : 'green' };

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
    next_mileage: number | null;
    remaining_km: number | null;
    status: string;
    vehicle?: Vehicle;
}
