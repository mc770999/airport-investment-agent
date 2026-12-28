import { compareCongestionTool } from './compare-congestion';
import { estimateUnmetDemandTool } from './estimate-unmet-demand';
import { findAirportsTool } from './find-airports';
import { longHaulShareTool } from './long-haul-share';
import { rankCandidatesTool } from './rank-candidates';

export const airportTools = {
  findAirports: findAirportsTool, rankCandidates: rankCandidatesTool, compareCongestion: compareCongestionTool, longHaulShare: longHaulShareTool, estimateUnmetDemand: estimateUnmetDemandTool,
};
