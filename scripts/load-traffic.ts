import { loadTraffic } from '../src/server/modules/airports/service.ts';

const { months, airports, firstMonth, newestMonth, withoutNewestMonth } = await loadTraffic();
console.log(`${months} months saved for ${airports} airports, from ${firstMonth} to ${newestMonth}. Without the newest month: ${withoutNewestMonth.join(', ') || 'none'}`);
