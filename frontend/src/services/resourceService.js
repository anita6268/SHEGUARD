import api from './api';

export const resourceService = {
  list: () => api.get('/resources').then((r) => r.data),
  create: (data) => api.post('/resources', data).then((r) => r.data),
  update: (id, data) => api.put(`/resources/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/resources/${id}`).then((r) => r.data),
};
