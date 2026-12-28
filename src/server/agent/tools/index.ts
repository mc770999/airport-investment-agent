import { offerChoicesTool } from './offer-choices';
import { rankCandidatesTool } from './rank-candidates';

export const airportTools = async () => ({ rankCandidates: rankCandidatesTool, offerChoices: offerChoicesTool });
