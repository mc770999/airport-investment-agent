'use client';
import messages from '@/common/messages/en.json';
import { Button } from '@/front/components/ui/button';
import './globals.css';

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center p-6 [font-family:system-ui]">
        <main role="alert" className="grid max-w-md justify-items-center gap-6 text-center">
          <p className="text-lg">{messages.errors.UNEXPECTED}</p>
          <Button className="rounded-full" onClick={retry}>{messages.chat.actions.tryAgain}</Button>
        </main>
      </body>
    </html>
  );
}
