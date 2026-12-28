import messages from '@/common/messages/en.json';

const { checks, results, sources } = messages.method;

export const CHECKS = [checks.demand, checks.gates, checks.finances];
export const RESULTS = [results.strong, results.possible, results.weak];

export const SOURCES = [
  { name: 'BTS T-100', use: sources.traffic, href: 'https://www.transtats.bts.gov/Tables.asp?QO_VQ=EEE' },
  { name: 'BTS On-Time Performance', use: sources.onTime, href: 'https://www.transtats.bts.gov/ontime/' },
  { name: 'FAA Terminal Area Forecast', use: sources.forecast, href: 'https://taf.faa.gov/' },
  { name: 'FAA runway data', use: sources.runways, href: 'https://adds-faa.opendata.arcgis.com/' },
  { name: 'OpenStreetMap', use: sources.gates, href: 'https://www.openstreetmap.org/' },
  { name: 'FAA CATS', use: sources.finances, href: 'https://cats.airports.faa.gov/' },
];
