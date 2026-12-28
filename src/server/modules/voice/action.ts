import { runAction } from '@/server/infra/run-action';
import { recordingInput } from './schemas';
import * as service from './service';

export const transcribeRecording = runAction('transcribeRecording', recordingInput, service.transcribeRecording);
