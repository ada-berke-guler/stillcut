import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // ffmpeg.wasm kendi worker'ını oluşturur; Vite'ın ön-paketlemesi bunu bozar.
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 1000 },
});
