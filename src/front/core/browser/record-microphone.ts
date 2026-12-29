import { soundLevel } from './sound-level';

function listenTo(microphone: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  const samples = new Float32Array(analyser.fftSize);
  context.createMediaStreamSource(microphone).connect(analyser);
  const readLevel = () => {
    analyser.getFloatTimeDomainData(samples);
    return soundLevel(samples);
  };
  return { readLevel, close: () => void context.close() };
}

export async function recordMicrophone(maxDurationMs: number) {
  const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
  const sound = listenTo(microphone);
  const recorder = new MediaRecorder(microphone);
  const parts: Blob[] = [];
  const { promise: recording, resolve } = Promise.withResolvers<Blob>();
  const finish = () => {
    if (recorder.state !== 'inactive') recorder.stop();
  };
  const timer = setTimeout(finish, maxDurationMs);

  recorder.ondataavailable = ({ data }) => parts.push(data);
  recorder.onstop = () => {
    clearTimeout(timer);
    sound.close();
    microphone.getTracks().forEach((track) => track.stop());
    resolve(new Blob(parts, { type: recorder.mimeType }));
  };
  recorder.start();
  return { recording, finish, readLevel: sound.readLevel };
}
