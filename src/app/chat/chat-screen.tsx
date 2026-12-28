'use client';
import { AfterFirstQuestion, ChatInput, ChatMessages, useChatScreen } from '@/front/features/chat/public';
import { Hero, HeroPhotos, HeroStill, HeroText } from '@/front/features/hero/public';

export function ChatScreen() {
  const { inConversation, animated } = useChatScreen();

  return (
    <Hero still={inConversation} animated={animated}>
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
