import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 60_000,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'tests/**/*.test.ts'],
    coverage: {
      // Ratchet medido 18/12/2026 no nascimento (src/App.tsx + src/lib/**):
      // local 91,01/79,86/87,35/92,53; CI 89,84/-/86,20/91,54 (menor
      // medição manda). Piso abaixo do menor medido; meta: subir sempre.
      thresholds: { statements: 89, branches: 78, functions: 86, lines: 91 },
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/lib/**', 'src/App.tsx'],
    },
  },
});
