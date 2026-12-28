import type { Metadata } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import type { ReactNode } from 'react';
import { APP_DESCRIPTION, APP_NAME } from '@/common/data/site-constants';
import { Chat, ConversationsButton, ConversationsSidebar } from '@/front/features/chat/public';
import { SiteHeader, SiteMenu, SiteName, SiteTabs } from '@/front/features/navigation/public';
import { cn } from '@/front/lib/utils';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-instrument-serif' });

export const metadata: Metadata = { title: { default: APP_NAME, template: `%s | ${APP_NAME}` }, description: APP_DESCRIPTION };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(geistSans.variable, geistMono.variable, instrumentSerif.variable)}>
      <body>
        <Chat>
          <ConversationsSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <SiteHeader>
              <ConversationsButton />
              <SiteName />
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
