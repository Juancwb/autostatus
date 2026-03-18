import axios from 'axios';

const api = axios.create({
    baseURL: 'http://api.autostatus.local/api',
    withCredentials: true,
    headers: {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    }
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('@AutoStatus:user');
        }
        return Promise.reject(error);
    }
);

export default api;
