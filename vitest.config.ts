import { defineConfig } from 'vitest/config';
import { alias } from './config/autoconsent.ts';

export default defineConfig({
  resolve: { alias },
  test: { environment: 'jsdom', include: ['tests/unit/**/*.test.ts'] },
});
