import { Suspense } from 'react';
import { AfterFirstQuestion, ChatInput, ChatMessages, ConversationUrl } from '@/front/features/chat/public';
import { Hero, HeroPhotos, HeroStill, HeroText } from '@/front/features/hero/public';

export default function ChatPage() {
  return (
    <Hero>
      <Suspense><ConversationUrl /></Suspense>
      <HeroPhotos />
      <HeroText />
      <AfterFirstQuestion>
        <HeroStill>
          <ChatMessages />
        </HeroStill>
      </AfterFirstQuestion>
      <ChatInput />
    </Hero>
  );
}
