import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiPort = env.VITE_API_PORT || '5000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // The client calls relative /api URLs; in dev, Vite forwards them to Express.
      // 127.0.0.1, not localhost: Node may resolve localhost to ::1 or 127.0.0.1, and a failed
      // attempt on one address family is a suspected cause of an intermittent proxy 502.
      proxy: { '/api': `http://127.0.0.1:${apiPort}` },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './tests/setup.js',
      include: ['tests/**/*.test.{js,jsx}'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/main.jsx'],
        reporter: ['text', 'html'],
      },
    },
  };
});
