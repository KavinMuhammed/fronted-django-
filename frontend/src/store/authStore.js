import { create } from 'zustand';
import api from '../services/api';

export const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('royal_token') || null,
  isAuthenticated: !!localStorage.getItem('royal_token'),
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      // Endpoint to be matched with actual Django backend.
      const res = await api.post('/token/', { email, password });
      localStorage.setItem('royal_token', res.data.access);
      set({ 
        token: res.data.access, 
        isAuthenticated: true, 
        loading: false 
      });
      return true;
    } catch (err) {
      set({ 
        error: err.response?.data?.detail || 'Authentication failed. Please verify your royal credentials.', 
        loading: false 
      });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('royal_token');
    set({ user: null, token: null, isAuthenticated: false });
  }
}));
