import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/**/*.test.{ts,tsx}'] },
  resolve: { alias: { '@': `${import.meta.dirname}/src`, 'server-only': `${import.meta.dirname}/test/server-only.ts`, 'next/cache': `${import.meta.dirname}/test/next-cache.ts` } },
});
