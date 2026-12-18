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
      // statements 91,01 / branches 79,86 / functions 87,35 / lines 92,53.
      // Piso no medido (arredondado para baixo); meta: subir a cada passada.
      thresholds: { statements: 91, branches: 79, functions: 87, lines: 92 },
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/lib/**', 'src/App.tsx'],
    },
  },
});
