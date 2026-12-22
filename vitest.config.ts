import { defineConfig } from 'vitest/config';
import { alias } from './autoconsent.alias';

export default defineConfig({
  resolve: { alias },
  test: { environment: 'jsdom', include: ['tests/unit/**/*.test.ts'] },
});
