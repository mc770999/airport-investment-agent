import {
  AfterFirstQuestion, BeforeFirstQuestion, Chat, ChatInput, ChatMessages, ConversationsButton, ConversationsSidebar,
} from '@/front/features/chat/public';
import { Hero, HeroBrand, HeroPhotos, HeroPlayButton, HeroStill, HeroText } from '@/front/features/hero/public';

export default function Page() {
  return (
    <Chat>
      <ConversationsSidebar />
      <Hero>
        <HeroPhotos />
        <HeroBrand />
        <ConversationsButton />
        <BeforeFirstQuestion>
          <HeroText />
          <HeroPlayButton />
        </BeforeFirstQuestion>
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
