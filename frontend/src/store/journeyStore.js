import { create } from 'zustand';
import { journeyService } from '../services/journeyService';
import { emergencyService } from '../services/emergencyService';

const useJourneyStore = create((set, get) => ({
  activeJourney: null,
  journeys: [],
  currentJourney: null,
  timeline: [],
  loading: false,
  error: null,

  fetchActive: async () => {
    try {
      const journeys = await journeyService.list();
      // Only treat non-terminal states as active for SOS purposes.
      // RESOLVED is excluded so the SOS button can never be enabled for a
      // journey that has already been resolved. EMERGENCY is kept so
      // ShieldModePage can show its Resolve Emergency UI.
      const active = journeys.find((j) =>
        ['CREATED', 'ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED', 'EMERGENCY'].includes(j.status)
      );
      set({ activeJourney: active || null, journeys });
      return active || null;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to fetch journeys' });
    }
  },

  fetchAll: async (status) => {
    set({ loading: true });
    try {
      const journeys = await journeyService.list(status);
      set({ journeys, loading: false });
    } catch (err) {
      set({ loading: false, error: err.response?.data?.message || 'Failed to fetch journeys' });
    }
  },

  fetchJourney: async (id) => {
    set({ loading: true });
    try {
      const journey = await journeyService.get(id);
      set({ currentJourney: journey, loading: false });
      return journey;
    } catch (err) {
      set({ loading: false, error: err.response?.data?.message || 'Failed to fetch journey' });
    }
  },

  fetchTimeline: async (id) => {
    try {
      const timeline = await journeyService.getTimeline(id);
      set({ timeline });
      return timeline;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to fetch timeline' });
    }
  },

  createJourney: async (data) => {
    const journey = await journeyService.create(data);
    set({ activeJourney: journey });
    return journey;
  },

  startJourney: async (id) => {
    const journey = await journeyService.start(id);
    set({ activeJourney: journey, currentJourney: journey });
    return journey;
  },

  completeJourney: async (id) => {
    const journey = await journeyService.complete(id);
    set({ activeJourney: null, currentJourney: journey });
    return journey;
  },

  cancelJourney: async (id) => {
    const journey = await journeyService.cancel(id);
    set({ activeJourney: null, currentJourney: journey });
    return journey;
  },

  resolveJourney: async (id) => {
    const journey = await journeyService.resolve(id);
    set({ activeJourney: null, currentJourney: journey });
    return journey;
  },

  checkIn: async (id, data) => {
    const result = await journeyService.checkIn(id, data);
    if (result.journey) {
      set({ activeJourney: result.journey, currentJourney: result.journey });
    }
    return result;
  },

    resolveEmergency: async (id) => {
    // User-initiated emergency resolution resolves the entire journey.
    // The backend resolveJourney() clears nextCheckIn and resolves the
    // associated emergency record, keeping these as distinct backend states.
    const journey = await journeyService.resolve(id);
    set({ activeJourney: null, currentJourney: journey });
    return journey;
  },

  updateLocation: async (id, data) => {
    return await journeyService.updateLocation(id, data);
  },

  triggerSOS: async (journeyId, location) => {
    const result = await emergencyService.sos({ journeyId, location });
    if (result.journey) {
      set({ activeJourney: result.journey, currentJourney: result.journey });
    }
    return result;
  },

  updateActiveJourney: (journey) => {
    set({ activeJourney: journey, currentJourney: journey });
  },

  clearActive: () => set({ activeJourney: null }),
}));

export default useJourneyStore;
