import { useEffect, useRef, useState } from 'react';
import { voiceSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { useAction } from '@/front/core/actions/use-action';
import { recordMicrophone } from '@/front/core/browser/record-microphone';
import { transcribeRecording } from '../voice-requests';

export type VoiceStatus = 'idle' | 'listening' | 'transcribing';

export function useVoiceQuestion(onSpoken: (text: string) => void) {
  const [readVoice, setReadVoice] = useState<() => number>();
  const [failure, setFailure] = useState<string>();
  const { run: transcribe, pending, error, clearError } = useAction(transcribeRecording, ({ text }) => onSpoken(text));
  const starting = useRef(false);
  const left = useRef(false);
  const cancelled = useRef(false);
  const finishRecording = useRef<() => void>(undefined);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      finishRecording.current?.();
    };
  }, []);

  const clearErrors = () => {
    setFailure(undefined);
    clearError();
  };

  const start = async () => {
    if (starting.current) return;
    starting.current = true;
    cancelled.current = false;
    clearErrors();
    const started = await recordMicrophone(voiceSettings.recording.maxDurationMs).catch(() => undefined);
    starting.current = false;
    if (!started) return setFailure(messages.chat.voice.microphoneFailed);
    if (left.current) return started.finish();

    finishRecording.current = started.finish;
    setReadVoice(() => started.readVoice);
    const recording = await started.recording;
    setReadVoice(undefined);
    if (left.current || cancelled.current) return;
    if (!recording) return setFailure(messages.errors.NO_SPEECH_HEARD);
    await transcribe(recording);
  };

  const finish = () => finishRecording.current?.();
  const cancel = () => {
    cancelled.current = true;
    finish();
  };

  const status: VoiceStatus = readVoice ? 'listening' : pending ? 'transcribing' : 'idle';
  return { status, readVoice, start, finish, cancel, error: failure ?? error, clearError: clearErrors };
}
