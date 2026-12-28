import { loadTraffic } from '../src/server/modules/airports/service.ts';

const { months, airports, newestMonth } = await loadTraffic();
console.log(`${months} months saved for ${airports} airports, until ${newestMonth}`);
