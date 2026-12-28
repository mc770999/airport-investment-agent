import type { AirportMessage } from '@/common/types/airport-message';
import { AgentMessage } from './agent-message';
import { UserMessage } from './user-message';

export function ChatMessage({ message, isLast }: { message: AirportMessage; isLast: boolean }) {
  return message.role === 'user' ? <UserMessage message={message} /> : <AgentMessage message={message} isLast={isLast} />;
}
