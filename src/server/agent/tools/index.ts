import type { Region } from '@/common/types/region';
import { compareCongestionTool } from './compare-congestion';
import { longFlightShareTool } from './long-flight-share';
import { offerChoicesTool } from './offer-choices';
import { rankCandidatesTool } from './rank-candidates';
import { setLongFlightRulesTool } from './set-long-flight-rules';
import { setWeightsTool } from './set-weights';

export const airportTools = (regions: Region[]) => ({ setWeights: setWeightsTool, rankCandidates: rankCandidatesTool(regions), setLongFlightRules: setLongFlightRulesTool, longFlightShare: longFlightShareTool, compareCongestion: compareCongestionTool, offerChoices: offerChoicesTool });
