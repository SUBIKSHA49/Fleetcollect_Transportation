import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vc_auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthEndpoint =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');
      if (!isAuthEndpoint) {
        localStorage.removeItem('vc_auth_token');
        localStorage.removeItem('vc_auth_user');
        window.dispatchEvent(new Event('vc:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const vehicleAPI = {
  create: (payload) => api.post('/vehicles', payload),
  update: (recordId, payload) => api.put(`/vehicles/${encodeURIComponent(recordId)}`, payload),
  releaseLock: (recordId) => api.post(`/vehicles/${encodeURIComponent(recordId)}/release-lock`),
  changeArea: (recordId, area) =>
    api.patch(`/vehicles/${encodeURIComponent(recordId)}/area`, { area }),
  getActiveTrip: (date) => api.get('/vehicles/active/today', { params: { date } }),
  saveExpenses: (recordId, payload) =>
    api.put(`/vehicles/${encodeURIComponent(recordId)}/expenses`, payload),
  getByRecordId: (recordId) => api.get(`/vehicles/${encodeURIComponent(recordId)}`),
  list: (params = {}) => api.get('/vehicles', { params }),
  stats: () => api.get('/vehicles/stats'),
};

export const masterAPI = {
  getAll: () => api.get('/masters'),
  createArea: (payload) => api.post('/masters/areas', payload),
  deleteArea: (id) => api.delete(`/masters/areas/${encodeURIComponent(id)}`),
  getShopsByArea: (area) => api.get('/masters/shops', { params: { area } }),
  createShop: (payload) => api.post('/masters/shops', payload),
  updateShop: (id, payload) => api.put(`/masters/shops/${encodeURIComponent(id)}`, payload),
  deleteShop: (id) => api.delete(`/masters/shops/${encodeURIComponent(id)}`),
  createLoader: (payload) => api.post('/masters/loaders', payload),
  updateLoader: (id, payload) => api.put(`/masters/loaders/${encodeURIComponent(id)}`, payload),
  deleteLoader: (id) => api.delete(`/masters/loaders/${encodeURIComponent(id)}`),
  createDriver: (payload) => api.post('/masters/drivers', payload),
  updateDriver: (id, payload) => api.put(`/masters/drivers/${encodeURIComponent(id)}`, payload),
  deleteDriver: (id) => api.delete(`/masters/drivers/${encodeURIComponent(id)}`),
  createVehicle: (payload) => api.post('/masters/vehicles', payload),
  updateVehicle: (id, payload) => api.put(`/masters/vehicles/${encodeURIComponent(id)}`, payload),
  deleteVehicle: (id) => api.delete(`/masters/vehicles/${encodeURIComponent(id)}`),
};

export const collectionAPI = {
  createShop: (payload) => api.post('/collections', payload),
  updateShop: (collectionId, payload) =>
    api.put(`/collections/${encodeURIComponent(collectionId)}/shop`, payload),
  submitMaterials: (collectionId, payload) =>
    api.put(`/collections/${encodeURIComponent(collectionId)}/materials`, payload),
  getById: (collectionId) => api.get(`/collections/${encodeURIComponent(collectionId)}`),
  deleteShop: (collectionId) => api.delete(`/collections/${encodeURIComponent(collectionId)}`),
  listByVehicle: (recordId) =>
    api.get(`/collections/vehicle/${encodeURIComponent(recordId)}`),
};

export const excelAPI = {
  status: () => api.get('/excel/status'),
  sync: () => api.post('/excel/sync'),
  download: () => api.get('/excel/download', { responseType: 'blob' }),
};

export default api;
