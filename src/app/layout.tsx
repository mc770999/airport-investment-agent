import type { Metadata } from 'next';
import { Geist, Playfair_Display } from 'next/font/google';
import type { ReactNode } from 'react';
import { APP_DESCRIPTION, APP_NAME } from '@/common/data/site-constants';
import { cn } from '@/front/lib/utils';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const playfairDisplay = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });

export const metadata: Metadata = { title: APP_NAME, description: APP_DESCRIPTION };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(geistSans.variable, playfairDisplay.variable)}>
      <body>{children}</body>
    </html>
  );
}
