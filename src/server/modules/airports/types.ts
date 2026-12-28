export type SizeGroup = 'large' | 'medium' | 'small' | 'nonHub';
export type DemandFigures = { growth: number; recentChange: number; seatsFilled: number };
export type GateUse = { gates: number; daytimePlanes: number };

export type AirportTraffic = {
  id: number;
  cityAreaId: number;
  flights: number;
  code: string;
  name: string;
  city: string;
  region: string | null;
  passengers: number;
  previousPassengers: number;
  seats: number;
  forecastStart: number;
  forecastEnd: number;
};

export type AirportFigures = DemandFigures & {
  code: string;
  name: string;
  city: string;
  region: string | null;
  sizeGroup: SizeGroup;
  passengers: number;
  addedPassengers: number;
  gateUse?: GateUse;
};

export type CheckStatus = 'pass' | 'fail' | 'noData';
export type Verdict = 'strong' | 'possible' | 'weak';

export type Candidate = AirportFigures & {
  normal: DemandFigures;
  verdict: Verdict;
  closeCall: boolean;
  checks: { demand: CheckStatus; gates: CheckStatus; finances: CheckStatus };
};

export type FlightCounts = { flights: number; longHaul: number; ifShorter: number; ifLonger: number };
export type FlightShare = FlightCounts & { airportId: number; cargoOnly: boolean };
export type LongHaulRoute = { airportId: number; code: string; city: string; cargoOnly: boolean; miles: number; flights: number };

export type CongestionLevel = 'high' | 'medium' | 'low';
export type DelayFigures = { code: string; city: string; extraTaxi: number; lateShare: number; airTrafficDelay: number; coverage: number };
export type Congestion = DelayFigures & { places: { extraTaxi: number; lateShare: number; airTrafficDelay: number }; score: number; level: CongestionLevel };

export type RouteMonthFigures = { code: string; city: string; passengers: number; seats: number; departures: number };
export type UnmetRange = { low: number; high: number };
export type UnmetRoute = RouteMonthFigures & { turnedAway: UnmetRange };

export type PlaceNames = { regions: string[]; states: string[] };
