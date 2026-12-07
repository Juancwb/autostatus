import { maintenanceStatusLabel, vehicleStatusLabel } from '../lib/format.ts';

const colors: Record<string, string> = {
    disponivel: 'green', concluida: 'green',
    em_uso: 'blue', em_andamento: 'blue',
    manutencao: 'orange', agendada: 'orange',
    inativo: 'gray', cancelada: 'gray',
};

export function StatusBadge({ status }: { status: string }) {
    const label = vehicleStatusLabel[status] ?? maintenanceStatusLabel[status] ?? status;
    return <span className={`badge badge-${colors[status] ?? 'gray'}`}>{label}</span>;
}
