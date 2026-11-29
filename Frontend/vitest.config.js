import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Same JSX runtime as the app build, so components do not need to import React.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    //environment: 'node',
    include: ['src/**/*.test.{js,jsx}']
  }
});
