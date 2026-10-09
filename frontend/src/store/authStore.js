import { create } from 'zustand';
import { authService } from '../services/authService';
import { connectSocket, disconnectSocket } from '../services/socketService';

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('sheguard_user') || 'null'),
  token: localStorage.getItem('sheguard_token'),
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const data = await authService.login({ email, password });
      localStorage.setItem('sheguard_token', data.token);
      localStorage.setItem('sheguard_user', JSON.stringify(data.user));
      connectSocket();
      set({ user: data.user, token: data.token, loading: false });
      return data;
    } catch (err) {
      set({ loading: false, error: err.response?.data?.message || 'Login failed' });
      throw err;
    }
  },

  register: async (name, email, password, phone) => {
    set({ loading: true, error: null });
    try {
      const data = await authService.register({ name, email, password, phone });
      localStorage.setItem('sheguard_token', data.token);
      localStorage.setItem('sheguard_user', JSON.stringify(data.user));
      connectSocket();
      set({ user: data.user, token: data.token, loading: false });
      return data;
    } catch (err) {
      set({ loading: false, error: err.response?.data?.message || 'Registration failed' });
      throw err;
    }
  },

  logout: () => {
    disconnectSocket();
    localStorage.removeItem('sheguard_token');
    localStorage.removeItem('sheguard_user');
    set({ user: null, token: null });
  },

  updateProfile: async (data) => {
    try {
      const updated = await authService.updateProfile(data);
      localStorage.setItem('sheguard_user', JSON.stringify(updated));
      set({ user: updated });
      return updated;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Update failed' });
      throw err;
    }
  },

  refreshUser: async () => {
    try {
      const user = await authService.getMe();
      localStorage.setItem('sheguard_user', JSON.stringify(user));
      set({ user });
      return user;
    } catch {
      // token might be invalid
    }
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
