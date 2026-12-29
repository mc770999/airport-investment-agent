/**
 * Messages that scroll under the question box blur and fade into the background, over the whole width of the chat area.
 * It lies inside the box, so it follows the box's height. The faded part is a copy of the background, as tall as the screen
 * and anchored at its lower edge, so its drawings lie exactly on the real ones and no colour changes.
 */
export function BottomFade() {
  return (
    <div aria-hidden className="pointer-events-none absolute -top-8 -bottom-6 left-[calc(50%-50cqw-1.25rem)] -z-10 w-[calc(100cqw+2.5rem)] *:absolute *:inset-0 *:animate-in *:delay-700 *:duration-1000 *:fill-mode-backwards *:fade-in">
      <div className="mask-[linear-gradient(transparent,black_40%)] backdrop-blur-[6px]" />
      <div className="overflow-hidden mask-[linear-gradient(transparent,rgb(0_0_0/0.55)_35%,black_70%)]">
        <div className="absolute inset-x-0 bottom-0 h-dvh bg-chat-ground">
          <div className="chat-pattern size-full" />
        </div>
      </div>
    </div>
  );
}
