import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const initialState = { user: null, status: 'idle' /* idle | bootstrapping | authenticated | guest */ };

const useAuthStore = create(
  persist(
    (set, get) => ({
      ...initialState,

      setUser: (user) => set({ user, status: 'authenticated' }),

      startBootstrap: () => set({ status: 'bootstrapping' }),

      markGuest: () => set({ user: null, status: 'guest' }),

      forceLogout: () => set({ ...initialState, status: 'guest' }),

      clearUser: () => set({ user: null, status: 'idle' }),

      isAuthenticated: () => get().status === 'authenticated',
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }), // persist only user info, not status
    },
  ),
);

export default useAuthStore;
