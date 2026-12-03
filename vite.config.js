import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Deux entrées : le musée à routes (index.html) et la frise déroulante (deroulant.html).
    rollupOptions: { input: { index: 'index.html', deroulant: 'deroulant.html' } },
  },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.js'],
      exclude: ['src/**/*.test.js'],
    },
  },
});
