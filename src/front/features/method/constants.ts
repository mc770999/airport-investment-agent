import messages from '@/common/messages/en.json';

const { sources } = messages.method;

export const SOURCES = [
  { name: 'BTS T-100', use: sources.traffic, href: 'https://data.bts.gov/d/r495-tyji' },
  { name: 'OpenStreetMap', use: sources.gates, href: 'https://www.openstreetmap.org/copyright' },
];
