import type { Metadata } from 'next';
import { Geist, Instrument_Serif } from 'next/font/google';
import type { ReactNode } from 'react';
import { APP_DESCRIPTION, APP_NAME } from '@/common/data/site-constants';
import { cn } from '@/front/lib/utils';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-instrument-serif' });

export const metadata: Metadata = { title: APP_NAME, description: APP_DESCRIPTION };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(geistSans.variable, instrumentSerif.variable)}>
      <body>{children}</body>
    </html>
  );
}
