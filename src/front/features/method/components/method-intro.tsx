import messages from '@/common/messages/en.json';

export function MethodIntro() {
  return (
    <div className="pt-32 pb-12 sm:pt-40 sm:pb-16">
      <h1 className="animate-write pb-[0.18em] text-6xl leading-none tracking-tight sm:text-8xl">{messages.method.title}</h1>
      <p className="mt-3 max-w-2xl text-lg sm:text-2xl">{messages.method.intro}</p>
      <p className="mt-6 max-w-2xl text-muted-foreground">{messages.method.status}</p>
    </div>
  );
}
