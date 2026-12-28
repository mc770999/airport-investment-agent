import {
  AfterFirstQuestion, Chat, ChatInput, ChatMessages, ConversationsButton, ConversationsSidebar,
} from '@/front/features/chat/public';
import { Hero, HeroBrand, HeroPhotos, HeroStill, HeroText } from '@/front/features/hero/public';

export default function Page() {
  return (
    <Chat>
      <ConversationsSidebar />
      <Hero>
        <HeroPhotos />
        <HeroBrand />
        <ConversationsButton />
        <HeroText />
        <AfterFirstQuestion>
          <HeroStill>
            <ChatMessages />
          </HeroStill>
        </AfterFirstQuestion>
        <ChatInput />
      </Hero>
    </Chat>
  );
}
