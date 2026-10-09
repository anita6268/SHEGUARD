import api from './api';

export const guardianDashboardService = {
  overview: () => api.get('/guardian-dashboard').then((r) => r.data),
  detail: (id) => api.get(`/guardian-dashboard/${id}`).then((r) => r.data),
};
