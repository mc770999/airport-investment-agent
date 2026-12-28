import type { NextConfig } from 'next';

const config: NextConfig = {
  redirects: async () => [{ source: '/', destination: '/chat', permanent: false }],
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
};

export default config;
