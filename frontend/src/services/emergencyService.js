import api from './api';

export const emergencyService = {
  sos: (data) => api.post('/emergency/sos', data).then((r) => r.data),
  resolve: (journeyId) => api.post(`/emergency/resolve/${journeyId}`).then((r) => r.data),
};
