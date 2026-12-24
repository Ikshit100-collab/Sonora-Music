import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const bhariyaTarget = env.BHARIYA_API_URL || 'http://127.0.0.1:10020';

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/bhariya-api': {
          target: bhariyaTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/bhariya-api/, ''),
          timeout: 30000,
          proxyTimeout: 30000,
        },
      },
    },
  };
});
