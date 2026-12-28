export type AirportTraffic = {
  id: number;
  cityAreaId: number;
  flights: number;
  code: string;
  name: string;
  city: string;
  region: string | null;
  passengers: number;
  yearlyPassengers: number[];
  seats: number;
  gates: number | null;
  forecastEnd: number;
};

export type ExpansionFigures = { growth: number; seatsFilled: number; passengersPerGate: number };
export type AirportFigures = ExpansionFigures & { code: string; city: string; region: string; passengers: number; gates: number; yearlyChanges: number[] };
export type Candidate = AirportFigures & { places: ExpansionFigures; score: number; scoreWithoutGates: number; comparedWith: number };
export type UnscoredReason = 'noGates' | 'noHistory' | 'noOthers';

export type TrafficMonth = { airportId: number; month: string; departures: number; passengers: number; seats: number; internationalPassengers: number };
export type TrafficYear = Omit<TrafficMonth, 'airportId' | 'month'> & { year: number; firstMonth: string; lastMonth: string; filled: number | null };

export type FlightCounts = { flights: number; longHaul: number; ifShorter: number; ifLonger: number };
export type LongHaulShares = FlightCounts & { share: number | null; shareIfShorter: number | null; shareIfLonger: number | null };
export type FlightShare = FlightCounts & { airportId: number; cargoOnly: boolean };
export type LongHaulRoute = { airportId: number; code: string; city: string; cargoOnly: boolean; miles: number; flights: number };

export type CongestionLevel = 'high' | 'medium' | 'low';
export type TemporaryLimit = { from: string; until: string };
export type DelayFigures = { code: string; city: string; extraTaxi: number; lateShare: number; airTrafficDelay: number; coverage: number };
export type Congestion = DelayFigures & { places: { extraTaxi: number; lateShare: number; airTrafficDelay: number }; score: number; level: CongestionLevel; limit?: TemporaryLimit };

export type RouteMonthFigures = { code: string; city: string; passengers: number; seats: number; departures: number };
export type UnmetRange = { low: number; high: number };
export type UnmetRoute = RouteMonthFigures & { turnedAway: UnmetRange };

export type PlaceNames = { regions: string[]; states: string[] };
