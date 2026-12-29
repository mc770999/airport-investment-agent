import { silenceSettings } from './config';

const { afterSpeech, noSpeech, voice } = silenceSettings;

/** Turns how loud the sound is into how strong the voice is, from 0 to 1. Steady background noise counts as silence, which is 0. */
export function trackVoice() {
  let quietest = 1;
  let loudest = 0;

  return (level: number) => {
    quietest = Math.min(quietest, level);
    loudest = Math.max(loudest, level);
    const noise = Math.max(voice.minLevel, quietest + voice.aboveNoiseShare * (loudest - quietest));
    return level > noise ? (level - noise) / (1 - noise) : 0;
  };
}

export function watchSilence() {
  let heardAt: number | undefined;

  return (voiceStrength: number, passedMs: number) => {
    if (voiceStrength > 0) heardAt = passedMs;
    if (heardAt === undefined) return passedMs >= noSpeech.stopsAfterMs ? 'nothing heard' : 'listening';
    return passedMs - heardAt >= afterSpeech.stopsAfterMs ? 'finished' : 'listening';
  };
}
