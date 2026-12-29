import { useEffect, useRef, useState } from 'react';
import { voiceSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';
import { useAction } from '@/front/core/actions/use-action';
import { recordMicrophone } from '@/front/core/browser/record-microphone';
import { transcribeRecording } from '../voice-requests';

export type VoiceStatus = 'idle' | 'listening' | 'transcribing';

export function useVoiceQuestion(onSpoken: (text: string) => void) {
  const [readLevel, setReadLevel] = useState<() => number>();
  const [microphoneFailed, setMicrophoneFailed] = useState(false);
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
    setMicrophoneFailed(false);
    clearError();
  };

  const start = async () => {
    if (starting.current) return;
    starting.current = true;
    cancelled.current = false;
    clearErrors();
    const started = await recordMicrophone(voiceSettings.recording.maxDurationMs).catch(() => undefined);
    starting.current = false;
    if (!started) return setMicrophoneFailed(true);
    if (left.current) return started.finish();

    finishRecording.current = started.finish;
    setReadLevel(() => started.readLevel);
    const recording = await started.recording;
    setReadLevel(undefined);
    if (!left.current && !cancelled.current) await transcribe(recording);
  };

  const finish = () => finishRecording.current?.();
  const cancel = () => {
    cancelled.current = true;
    finish();
  };

  const status: VoiceStatus = readLevel ? 'listening' : pending ? 'transcribing' : 'idle';
  return { status, readLevel, start, finish, cancel, error: microphoneFailed ? messages.chat.voice.microphoneFailed : error, clearError: clearErrors };
}
