import api from './api';

export const guardianService = {
  list: () => api.get('/guardians').then((r) => r.data),
  create: (data) => api.post('/guardians', data).then((r) => r.data),
  update: (id, data) => api.put(`/guardians/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/guardians/${id}`).then((r) => r.data),
  setPrimary: (id) => api.patch(`/guardians/${id}/primary`).then((r) => r.data),
};
