import type { ReactNode } from 'react';

/** Campo de formulário com rótulo e mensagem de erro vinda da API. */
export function Field({ label, error, children, required }: { label: string; error?: string; children: ReactNode; required?: boolean }) {
    return (
        <div className={`form-group ${error ? 'has-error' : ''}`}>
            <label>{label}{required && <span className="required"> *</span>}</label>
            {children}
            {error && <small className="field-error">{error}</small>}
        </div>
    );
}
