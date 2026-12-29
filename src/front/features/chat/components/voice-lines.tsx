import { useEffect, useRef } from 'react';
import { chatSettings } from '../config';

const { widthPx, distancePx, addEveryMs, smoothShare } = chatSettings.voiceLines;

/** Lines that move to the left while the person speaks. Silence draws nothing. */
export function VoiceLines({ readVoice }: { readVoice: () => number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const shown = canvas.current;
    const pen = shown?.getContext('2d');
    if (!shown || !pen) return;
    const strengths = [0];
    let addedAt = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      const { clientWidth: width, clientHeight: height } = shown;
      while (now - addedAt >= addEveryMs) {
        strengths.unshift(strengths[0] + smoothShare * (readVoice() - strengths[0]));
        addedAt += addEveryMs;
      }
      strengths.length = Math.min(strengths.length, Math.ceil(width / distancePx) + 1);

      shown.width = width * devicePixelRatio;
      shown.height = height * devicePixelRatio;
      pen.scale(devicePixelRatio, devicePixelRatio);
      pen.strokeStyle = getComputedStyle(shown).color;
      pen.lineWidth = widthPx;
      pen.lineCap = 'round';
      const moved = Math.max(0, now - addedAt) / addEveryMs;
      strengths.forEach((strength, place) => {
        const half = (strength * (height - widthPx)) / 2;
        if (half < 0.5) return;
        const x = width + distancePx * (0.5 - place - moved);
        pen.beginPath();
        pen.moveTo(x, height / 2 - half);
        pen.lineTo(x, height / 2 + half);
        pen.stroke();
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [readVoice]);

  return <canvas ref={canvas} aria-hidden className="h-10 w-full min-w-0 flex-1 mask-r-from-95% mask-l-from-80% text-foreground" />;
}
