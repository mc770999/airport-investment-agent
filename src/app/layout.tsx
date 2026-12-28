import type { Metadata } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import type { ReactNode } from 'react';
import messages from '@/common/messages/en.json';
import { Chat, ConversationsButton, ConversationsSidebar, HomeButton } from '@/front/features/chat/public';
import { SiteHeader, SiteMenu, SiteTabs } from '@/front/features/navigation/public';
import { cn } from '@/front/lib/utils';
import { listConversations } from '@/server/modules/conversations/action';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-instrument-serif' });

const { appName, appDescription } = messages.common;

export const metadata: Metadata = { title: { default: appName, template: `%s | ${appName}` }, description: appDescription };

export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(geistSans.variable, geistMono.variable, instrumentSerif.variable)}>
      <body>
        <Chat saved={await listConversations()}>
          <ConversationsSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <SiteHeader>
              <ConversationsButton />
              <HomeButton />
              <SiteTabs />
              <SiteMenu />
            </SiteHeader>
            {children}
          </div>
        </Chat>
      </body>
    </html>
  );
}
