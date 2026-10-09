import api from './api';

export const reportService = {
  list: (params) => api.get('/reports', { params }).then((r) => r.data),
  get: (id) => api.get(`/reports/${id}`).then((r) => r.data),
  create: (data) => api.post('/reports', data).then((r) => r.data),
  remove: (id) => api.delete(`/reports/${id}`).then((r) => r.data),
};
