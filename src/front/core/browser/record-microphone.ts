export async function recordMicrophone(maxDurationMs: number) {
  const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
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
    microphone.getTracks().forEach((track) => track.stop());
    resolve(new Blob(parts, { type: recorder.mimeType }));
  };
  recorder.start();
  return { recording, finish };
}
