export const databaseSettings = {
  pool: { maxConnections: 5 },
  connection: { idleTimeoutSeconds: 300, connectTimeoutSeconds: 10, maxPipelinedQueries: 1 },
} as const;
