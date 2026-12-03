import axios from 'axios';

const TOKEN_KEY = 'teamhub_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://ems-y5mc.onrender.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isLoginCall = url.includes('/auth/login');

    if (status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(
        new CustomEvent('teamhub:unauthorized', {
          detail: {
            message: error.response?.data?.message || 'Session expired, please log in again.',
            code: error.response?.data?.code || 'UNAUTHORIZED',
          },
        })
      );
    }

    if (status === 403 && !isLoginCall) {
      window.dispatchEvent(new CustomEvent('teamhub:forbidden'));
    }

    return Promise.reject(error);
  }
);

export { TOKEN_KEY };
export default api;
