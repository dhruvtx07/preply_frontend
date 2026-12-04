import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Env-driven config (frontend/.env):
 *   PORT        -> dev & preview server port (default 5173)
 *   VITE_API_URL-> backend base URL
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT) || 5173;
  return {
    plugins: [react()],
    server: { port, host: true },
    preview: { port, host: true },
  };
});
