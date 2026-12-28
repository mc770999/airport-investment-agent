import messages from '@/common/messages/en.json';

const { facts, sources } = messages.method;

export const FACTS = [facts.growth, facts.seats, facts.gates];

export const SOURCES = [
  { name: 'BTS T-100', use: sources.traffic, href: 'https://www.transtats.bts.gov/Tables.asp?QO_VQ=EEE' },
  { name: 'BTS On-Time Performance', use: sources.onTime, href: 'https://www.transtats.bts.gov/ontime/' },
  { name: 'OpenStreetMap', use: sources.gates, href: 'https://www.openstreetmap.org/copyright' },
  { name: 'FAA Terminal Area Forecast', use: sources.forecast, href: 'https://taf.faa.gov/' },
];
