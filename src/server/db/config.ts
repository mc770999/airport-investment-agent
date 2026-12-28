export const databaseSettings = {
  pool: { maxConnections: 5 },
  connection: { idleTimeoutSeconds: 300, connectTimeoutSeconds: 10, maxPipelinedQueries: 1 },
  cache: { lifetimeSeconds: 60 * 60 * 24 },
} as const;
