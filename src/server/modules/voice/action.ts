import { runAction } from '@/server/infra/run-action';
import { transcribeRecordingSchema } from './schemas';
import * as service from './service';

export const transcribeRecording = runAction('transcribeRecording', transcribeRecordingSchema, service.transcribeRecording);
