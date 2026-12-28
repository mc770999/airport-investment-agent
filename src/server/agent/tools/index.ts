import { offerChoicesTool } from './offer-choices';
import { rankCandidatesTool } from './rank-candidates';
import { setWeightsTool } from './set-weights';

export const airportTools = async () => ({ setWeights: setWeightsTool, rankCandidates: rankCandidatesTool, offerChoices: offerChoicesTool });
