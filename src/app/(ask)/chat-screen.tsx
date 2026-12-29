'use client';
import { AfterFirstQuestion, ChatBackground, ChatMessages, ConversationNotice, EmptyChat, useChatScreen } from '@/front/features/chat/public';
import { Hero, HeroPhotos, HeroStill, HeroText } from '@/front/features/hero/public';
import { QuestionBox } from './question-box';

export function ChatScreen() {
  const { showsHome, showsEmptyChat, animated, canAsk } = useChatScreen();

  return (
    <Hero still={!showsHome} animated={animated}>
      <HeroPhotos />
      <ChatBackground shown={!showsHome} animated={animated} />
      <HeroText />
      <EmptyChat shown={showsEmptyChat} />
      <AfterFirstQuestion>
        <HeroStill>
          <ChatMessages />
        </HeroStill>
      </AfterFirstQuestion>
      {canAsk ? <QuestionBox /> : <ConversationNotice />}
    </Hero>
  );
}
