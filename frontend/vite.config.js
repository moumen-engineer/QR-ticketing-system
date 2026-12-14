import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const bookingApi = process.env.BOOKING_API_URL || 'http://localhost:8001';
const validationApi = process.env.VALIDATION_API_URL || 'http://localhost:8002';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    proxy: {
      '/api/validate/': {
        target: validationApi,
        changeOrigin: true,
      },
      '/api': {
        target: bookingApi,
        changeOrigin: true,
      },
    },
  },
});
