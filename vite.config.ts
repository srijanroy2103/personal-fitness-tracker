import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(() => {
  const basePath =
    process.env.VITE_BASE_PATH ||
    (process.env.GITHUB_PAGES === 'true' ? '/personal-fitness-tracker/' : '/');

  return {
    base: basePath,
    plugins: [react(), tailwindcss()],
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'charts-vendor': ['recharts'],
            'db-vendor': ['dexie', 'dexie-react-hooks'],
            'xlsx-vendor': ['xlsx'],
          },
        },
      },
    },
  };
});
