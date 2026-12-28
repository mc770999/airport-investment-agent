import { loadTraffic } from '../src/server/modules/airports/service.ts';

const { months, airports, newestMonth, withoutNewestMonth } = await loadTraffic();
console.log(`${months} months saved for ${airports} airports, until ${newestMonth}. Without the newest month: ${withoutNewestMonth.join(', ') || 'none'}`);
