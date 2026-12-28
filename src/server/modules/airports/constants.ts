export const SCORED_REGION = 'New England';

export const AIRPORTS = [
  { code: 'BOS', city: 'Boston, MA', gates: 110 },
  { code: 'BDL', city: 'Hartford, CT', gates: 22 },
  { code: 'PVD', city: 'Providence, RI', gates: 24 },
  { code: 'PWM', city: 'Portland, ME', gates: 11 },
  { code: 'HVN', city: 'New Haven, CT', gates: 3 },
  { code: 'BTV', city: 'Burlington, VT', gates: 10 },
  { code: 'MHT', city: 'Manchester, NH', gates: 14 },
  { code: 'BGR', city: 'Bangor, ME', gates: 7 },
  { code: 'ORH', city: 'Worcester, MA', gates: 6 },
  { code: 'PQI', city: 'Presque Isle, ME', gates: 1 },
  { code: 'AUG', city: 'Augusta, ME', gates: 1 },
];

export const MEASURED_FACTS = ['growth', 'seatsFilled', 'lastYear'] as const;
export const FACTS = ['passengersPerGate', ...MEASURED_FACTS] as const;
