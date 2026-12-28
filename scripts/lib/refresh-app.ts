import { loadSettings } from './config.ts';

export async function refreshApp(tables: string[]) {
  const { APP_URL: app, DATA_REFRESH_SECRET: secret } = process.env;
  if (!app || !secret) return console.log('APP_URL or DATA_REFRESH_SECRET is missing, so the app can show the old data for up to a day');

  const answer = await fetch(new URL('/api/refresh-data', app), {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret, tables }), signal: AbortSignal.timeout(loadSettings.refresh.requestTimeoutMs),
  }).catch(() => undefined);
  console.log(answer?.ok ? `the app will read ${tables.join(', ')} again` : 'The data was saved, but the app could not be told. It can show the old data for up to a day');
}
