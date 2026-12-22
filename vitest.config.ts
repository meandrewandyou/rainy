import { defineConfig } from 'vitest/config';
import { alias } from './autoconsent.alias.ts';

export default defineConfig({
  resolve: { alias },
  test: { environment: 'jsdom', include: ['tests/unit/**/*.test.ts'] },
});
