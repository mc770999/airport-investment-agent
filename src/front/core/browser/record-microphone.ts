import { silenceSettings } from './config';
import { trackVoice, watchSilence } from './silence';
import { soundLevel } from './sound-level';

function listenTo(microphone: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  const samples = new Float32Array(analyser.fftSize);
  context.createMediaStreamSource(microphone).connect(analyser);
  const voiceStrength = trackVoice();
  const readVoice = () => {
    analyser.getFloatTimeDomainData(samples);
    return voiceStrength(soundLevel(samples));
  };
  return { readVoice, isWorking: () => context.state === 'running', close: () => void context.close() };
}

/** The recording is undefined when it stopped by itself because nobody spoke. */
export async function recordMicrophone(maxDurationMs: number) {
  const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
  const sound = listenTo(microphone);
  const recorder = new MediaRecorder(microphone);
  const parts: Blob[] = [];
  const { promise: recording, resolve } = Promise.withResolvers<Blob | undefined>();
  const finish = () => {
    if (recorder.state !== 'inactive') recorder.stop();
  };
  const timer = setTimeout(finish, maxDurationMs);
  const startedAt = performance.now();
  const checkSilence = watchSilence();
  let nothingHeard = false;
  const silenceTimer = setInterval(() => {
    if (!sound.isWorking()) return;
    const state = checkSilence(sound.readVoice(), performance.now() - startedAt);
    if (state === 'listening') return;
    nothingHeard = state === 'nothing heard';
    finish();
  }, silenceSettings.check.everyMs);

  recorder.ondataavailable = ({ data }) => parts.push(data);
  recorder.onstop = () => {
    clearTimeout(timer);
    clearInterval(silenceTimer);
    sound.close();
    microphone.getTracks().forEach((track) => track.stop());
    resolve(nothingHeard ? undefined : new Blob(parts, { type: recorder.mimeType }));
  };
  recorder.start();
  return { recording, finish, readVoice: sound.readVoice };
}
