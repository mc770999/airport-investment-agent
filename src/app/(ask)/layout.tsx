import type { ReactNode } from 'react';
import { ChatScreen } from './chat-screen';

export default function AskLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ChatScreen />
      {children}
    </>
  );
}
