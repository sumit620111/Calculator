import axios from 'axios';

const TOKEN_KEY = 'splitsmart_token';
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (
    import.meta.env.PROD
      ? 'https://calculator-1-hj5d.onrender.com/api'
      : 'http://localhost:5000/api'
  ),
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && sessionStorage.getItem(TOKEN_KEY)) {
    sessionStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('splitsmart:auth-expired'));
  }
  return Promise.reject(error);
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.message || 'The server request failed.';
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export default api;
