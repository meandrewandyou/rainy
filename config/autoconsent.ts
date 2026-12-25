import { fileURLToPath } from 'node:url';

const lib = (file: string) =>
  fileURLToPath(new URL(`../node_modules/@duckduckgo/autoconsent/lib/${file}`, import.meta.url));

/**
 * The package ships its engine and its text heuristics as two bundles that repeat ~90 KB of patterns.
 * Building both from its (unmodified) sources lets them share that code in the script that runs on every page.
 */
export const alias = [
  { find: /^@duckduckgo\/autoconsent$/, replacement: lib('web.ts') },
  { find: /^@duckduckgo\/autoconsent\/heuristics$/, replacement: lib('heuristic-classify.ts') },
];
