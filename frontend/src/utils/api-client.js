import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000
});

api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('bookme_token') || localStorage.getItem('bookme_token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
