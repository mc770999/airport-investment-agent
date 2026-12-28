import { APP_NAME } from '@/common/data/site-constants';
import { AfterFirstQuestion, BeforeFirstQuestion, Chat, ChatInput, ChatMessages } from '@/front/features/chat/public';
import { Hero, HeroPhotos, HeroPlayButton, HeroText } from '@/front/features/hero/public';

export default function Page() {
  return (
    <Chat>
      <BeforeFirstQuestion>
        <Hero>
          <HeroPhotos />
          <HeroText />
          <ChatInput />
          <HeroPlayButton />
        </Hero>
      </BeforeFirstQuestion>

      <AfterFirstQuestion>
        <div className="mx-auto flex h-dvh max-w-3xl flex-col items-center px-4">
          <header className="w-full py-5"><h1 className="text-sm font-semibold tracking-[0.3em] uppercase">{APP_NAME}</h1></header>
          <main className="min-h-0 w-full flex-1"><ChatMessages /></main>
          <footer className="flex w-full justify-center py-5"><ChatInput autoFocus /></footer>
        </div>
      </AfterFirstQuestion>
    </Chat>
  );
}
