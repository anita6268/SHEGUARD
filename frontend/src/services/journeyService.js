import api from './api';

export const journeyService = {
  list: (status) => api.get('/journeys', { params: status ? { status } : {} }).then((r) => r.data),
  get: (id) => api.get(`/journeys/${id}`).then((r) => r.data),
  create: (data) => api.post('/journeys', data).then((r) => r.data),
  start: (id) => api.post(`/journeys/${id}/start`).then((r) => r.data),
  complete: (id) => api.post(`/journeys/${id}/complete`).then((r) => r.data),
  cancel: (id) => api.post(`/journeys/${id}/cancel`).then((r) => r.data),
  resolve: (id) => api.post(`/journeys/${id}/resolve`).then((r) => r.data),
  checkIn: (id, data) => api.post(`/journeys/${id}/checkins`, data).then((r) => r.data),
  resolveEmergency: (id) => api.post(`/journeys/${id}/resolve-emergency`).then((r) => r.data),
  updateLocation: (id, data) => api.post(`/journeys/${id}/location`, data).then((r) => r.data),
  getEvents: (id) => api.get(`/journeys/${id}/events`).then((r) => r.data),
  getCheckIns: (id) => api.get(`/journeys/${id}/checkins`).then((r) => r.data),
  getLocations: (id) => api.get(`/journeys/${id}/locations`).then((r) => r.data),
  getTimeline: (id) => api.get(`/journeys/${id}/timeline`).then((r) => r.data),
  getHistory: (range) => api.get('/journeys/history', { params: { range } }).then((r) => r.data),
  getActive: () => api.get('/journeys').then((r) => {
    const active = r.data.find((j) =>
      ['CREATED', 'ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED', 'EMERGENCY'].includes(j.status)
    );
    return active || null;
  }),
};
