import type { AirportFigures, Candidate, CheckStatus, DemandFigures, Verdict } from './types';

export const HEAVY_GATE_USE = 0.7;
export const CLOSE_POINTS = 0.1;

const statusOf = (passes: boolean): CheckStatus => (passes ? 'pass' : 'fail');

function verdictOf({ demand, gates, finances }: Candidate['checks']): Verdict {
  if (demand !== 'pass') return 'weak';
  return gates === 'pass' && finances === 'pass' ? 'strong' : 'possible';
}

export function judgeAirport(airport: AirportFigures, normal: DemandFigures): Candidate {
  const aheadBy = Math.min(airport.growth - normal.growth, airport.seatsFilled - normal.seatsFilled);
  const checks = {
    demand: statusOf(aheadBy > 0),
    gates: airport.gateUse ? statusOf(airport.gateUse.daytimePlanes / airport.gateUse.gates >= HEAVY_GATE_USE) : 'noData',
    finances: 'noData',
  } satisfies Candidate['checks'];

  return { ...airport, normal, checks, verdict: verdictOf(checks), closeCall: Math.abs(aheadBy) < CLOSE_POINTS };
}
