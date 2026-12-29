import type { MessageFolder } from '@/common/types/file';
import type { Region } from '@/common/types/region';
import { createReportFileTool, createTableFileTool } from './create-files';
import { longFlightShareTool } from './long-flight-share';
import { offerChoicesTool } from './offer-choices';
import { rankCandidatesTool } from './rank-candidates';
import { setLongFlightRulesTool } from './set-long-flight-rules';
import { setWeightsTool } from './set-weights';

export const airportTools = (regions: Region[], folder: MessageFolder) => ({
  setWeights: setWeightsTool,
  rankCandidates: rankCandidatesTool(regions),
  setLongFlightRules: setLongFlightRulesTool,
  longFlightShare: longFlightShareTool,
  offerChoices: offerChoicesTool,
  createTableFile: createTableFileTool(folder),
  createReportFile: createReportFileTool(folder),
});
