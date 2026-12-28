import type { Region } from '@/common/types/region';
import { offerChoicesTool } from './offer-choices';
import { rankCandidatesTool } from './rank-candidates';
import { setWeightsTool } from './set-weights';

export const airportTools = (regions: Region[]) => ({ setWeights: setWeightsTool, rankCandidates: rankCandidatesTool(regions), offerChoices: offerChoicesTool });
