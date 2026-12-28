import type { AirportMessage } from '@/common/types/airport-message';
import { AgentMessage } from './agent-message';
import { UserMessage } from './user-message';

export function ChatMessage({ message }: { message: AirportMessage }) {
  return message.role === 'user' ? <UserMessage message={message} /> : <AgentMessage message={message} />;
}
