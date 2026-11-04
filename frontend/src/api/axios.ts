import axios from 'axios';

const apiHost = window.location.hostname;
const defaultBaseUrl = apiHost === 'localhost' 
  ? 'http://localhost:8080/api' 
  : `http://${apiHost}:8080/api`;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || defaultBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('[API Error]', error.response?.status, error.message);
    return Promise.reject(error);
  }
);

export default apiClient;
