export type SizeGroup = 'large' | 'medium' | 'small' | 'nonHub';
export type DemandFigures = { growth: number; recentChange: number; seatsFilled: number };
export type GateUse = { gates: number; daytimePlanes: number };

export type AirportTraffic = {
  code: string;
  name: string;
  city: string;
  state: string | null;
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
  state: string | null;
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
