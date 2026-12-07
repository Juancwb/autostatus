import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

type ToastType = 'success' | 'error';
interface Toast { id: number; type: ToastType; message: string }

interface ToastContextData {
    success: (message: string) => void;
    error: (message: string) => void;
}

const ToastContext = createContext<ToastContextData>({} as ToastContextData);

/** Notificações rápidas (feedback de sucesso/erro) no canto da tela. */
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const remove = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));

    const push = useCallback((type: ToastType, message: string) => {
        const id = Date.now() + Math.random();
        setToasts((t) => [...t, { id, type, message }]);
        setTimeout(() => remove(id), type === 'error' ? 6000 : 3500);
    }, []);

    const success = useCallback((m: string) => push('success', m), [push]);
    const error = useCallback((m: string) => push('error', m), [push]);

    return (
        <ToastContext.Provider value={{ success, error }}>
            {children}
            <div className="toast-container" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.type}`}>
                        {t.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        <span>{t.message}</span>
                        <button onClick={() => remove(t.id)} aria-label="Fechar"><X size={16} /></button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
