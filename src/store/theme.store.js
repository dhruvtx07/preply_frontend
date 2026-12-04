import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const STORAGE_KEY = 'theme-storage';

const initialTheme = () => {
  if (typeof window === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const saved = parsed?.state?.theme;
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore malformed storage
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/**
 * Tiny persisted theme store. The resolved palette lives in styles/variables.css
 * (light + `[data-theme="dark"]`) and is applied to <html data-theme="..."> by App.
 */
const useThemeStore = create(
  persist(
    (set) => ({
      theme: initialTheme(),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);

export default useThemeStore;
