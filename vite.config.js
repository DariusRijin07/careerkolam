import { defineConfig } from 'vite';

export default defineConfig({
  build: { target: 'es2022' },
  // In development the checks run on the Python server: uvicorn app:app --port 8000
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  test: { environment: 'node' },
});
