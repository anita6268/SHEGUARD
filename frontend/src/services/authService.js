import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.put('/auth/me', data).then((r) => r.data),
  changePassword: (data) => api.put('/auth/me/password', data).then((r) => r.data),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  get: (id) => api.get(`/notifications/${id}`).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read/all').then((r) => r.data),
};

export const deviceService = {
  register: (data) => api.post('/devices/register', data).then((r) => r.data),
  list: () => api.get('/devices').then((r) => r.data),
  unregister: (token) => api.delete(`/devices/${encodeURIComponent(token)}`).then((r) => r.data),
};
