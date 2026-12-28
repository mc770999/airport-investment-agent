import type { PlaceNames } from '@/server/modules/airports/public';
import { compareCongestionTool } from './compare-congestion';
import { estimateUnmetDemandTool } from './estimate-unmet-demand';
import { findAirportsTool } from './find-airports';
import { longHaulShareTool } from './long-haul-share';
import { lookUpTrafficTool } from './look-up-traffic';
import { rankCandidatesTool } from './rank-candidates';

export const airportTools = (names: PlaceNames) => ({
  findAirports: findAirportsTool(names), rankCandidates: rankCandidatesTool(names), compareCongestion: compareCongestionTool, longHaulShare: longHaulShareTool, estimateUnmetDemand: estimateUnmetDemandTool,
  lookUpTraffic: lookUpTrafficTool(),
});
