import { airportSettings } from './config';
import type { AirportFigures, Candidate, CheckStatus, DemandFigures, Verdict } from './types';

const statusOf = (passes: boolean): CheckStatus => (passes ? 'pass' : 'fail');

export function verdictOf({ demand, gates, finances }: Candidate['checks']): Verdict {
  if (demand !== 'pass') return 'weak';
  return gates === 'pass' && finances === 'pass' ? 'strong' : 'possible';
}

export function judgeAirport(airport: AirportFigures, normal: DemandFigures): Candidate {
  const aheadBy = Math.min(airport.growth - normal.growth, airport.seatsFilled - normal.seatsFilled);
  const checks = {
    demand: statusOf(aheadBy > 0),
    gates: airport.gateUse ? statusOf(airport.gateUse.daytimePlanes / airport.gateUse.gates >= airportSettings.gates.heavyUseFromShare) : 'noData',
    finances: 'noData',
  } satisfies Candidate['checks'];

  return { ...airport, normal, checks, verdict: verdictOf(checks), closeCall: Math.abs(aheadBy) < airportSettings.verdict.closeCallBelowPoints };
}
