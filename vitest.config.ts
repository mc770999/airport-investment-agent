import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': `${import.meta.dirname}/src`, 'server-only': `${import.meta.dirname}/test/server-only.ts` } },
});
