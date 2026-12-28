export const CHECKS = [
  { name: 'Demand', question: 'Will more passengers come?', passes: 'Expected growth and the share of seats filled are both above the middle of similar US airports.' },
  { name: 'Gates', question: 'Are the gates the problem?', passes: 'Gates are heavily used in the daytime, and the runways still have room for more flights.' },
  { name: 'Finances', question: 'Can the airport support a project?', passes: 'Revenue covers its costs and debt.' },
];

export const RESULTS = [
  { name: 'Strong', meaning: 'Passes all three checks.' },
  { name: 'Possible', meaning: 'Has demand, but fails another check or has no data for it.' },
  { name: 'Weak', meaning: 'No clear demand.' },
];

export const SOURCES = [
  { name: 'BTS T-100', use: 'Passengers, seats and flights, by airport and by route', href: 'https://www.transtats.bts.gov/Tables.asp?QO_VQ=EEE' },
  { name: 'BTS On-Time Performance', use: 'Delays, takeoff queues and time at the gate', href: 'https://www.transtats.bts.gov/ontime/' },
  { name: 'FAA Terminal Area Forecast', use: 'Expected passengers in future years', href: 'https://taf.faa.gov/' },
  { name: 'FAA runway data', use: 'Number and length of runways', href: 'https://adds-faa.opendata.arcgis.com/' },
  { name: 'OpenStreetMap', use: 'Number of gates, mapped by volunteers', href: 'https://www.openstreetmap.org/' },
  { name: 'FAA CATS', use: 'Airport revenue, costs and debt', href: 'https://cats.airports.faa.gov/' },
];

export const ASSUMPTIONS = [
  'Only airports with at least 250,000 boarding passengers a year are ranked.',
  'Airports are compared with US airports of similar size.',
  'A terminal expansion means the passenger building and its gates, not runways.',
  'Long haul means 3,000 miles or more.',
  'The pass marks are our own choice, not an industry standard.',
];

export const LIMITS = [
  'It is a first screening. It does not predict profit, because project costs are not public.',
  'It cannot see whether security, check-in or baggage areas are full.',
  'Delay figures cover only the airlines that report them.',
  'Missing data is shown as missing. It never counts as a pass or a fail.',
];
