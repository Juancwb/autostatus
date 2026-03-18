export function Dashboard() {
    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.8rem' }}>Dashboard</h1>
            </div>

            <div className="card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
                <p style={{ color: 'var(--text-secondary)' }}>O painel de indicadores será exibido aqui.</p>
            </div>
        </div>
    );
}
