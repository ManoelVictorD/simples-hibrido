import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Configuração só da mutação (Stryker): testes que exercitam núcleo e UI.
// Fuzz/visual/design ficam na suíte completa do CI — rodá-los por mutante
// estourava o timeout do workflow de mutação sem matar mutante a mais.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 60_000,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/lib/__tests__/core.test.ts', 'src/components/__tests__/App.test.tsx'],
  },
});
