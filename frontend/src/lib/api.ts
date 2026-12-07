import axios, { AxiosError } from 'axios';

/**
 * Cliente HTTP da API. Front-end e back-end ficam no mesmo domínio,
 * então a sessão vai no cookie (HttpOnly) e o axios envia o token CSRF
 * (cookie XSRF-TOKEN -> header X-XSRF-TOKEN) automaticamente.
 */
const api = axios.create({
    baseURL: '/api/v1',
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
});

const hasXsrfCookie = () => document.cookie.split('; ').some((c) => c.startsWith('XSRF-TOKEN='));

export async function ensureCsrfCookie() {
    await axios.get('/sanctum/csrf-cookie', { withCredentials: true });
}

// Antes de qualquer escrita, garante que o cookie CSRF existe.
api.interceptors.request.use(async (config) => {
    const method = (config.method || 'get').toLowerCase();
    if (method !== 'get' && !hasXsrfCookie()) {
        await ensureCsrfCookie();
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        // Sessão expirada: avisa o AuthContext para mandar o usuário ao login.
        if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
            window.dispatchEvent(new Event('auth:unauthorized'));
        }
        return Promise.reject(error);
    }
);

type ApiErrorBody = { message?: string; errors?: Record<string, string[]> };

/** Converte qualquer erro da API numa mensagem amigável para o usuário. */
export function getErrorMessage(error: unknown, fallback = 'Ocorreu um erro inesperado. Tente novamente.'): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
        }
        const data = error.response.data as ApiErrorBody | undefined;
        const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
        return firstFieldError || data?.message || fallback;
    }
    return fallback;
}

/** Erros por campo (para destacar inputs no formulário). */
export function getFieldErrors(error: unknown): Record<string, string> {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data as ApiErrorBody | undefined;
        if (data?.errors) {
            return Object.fromEntries(Object.entries(data.errors).map(([k, v]) => [k, v[0]]));
        }
    }
    return {};
}

export default api;
