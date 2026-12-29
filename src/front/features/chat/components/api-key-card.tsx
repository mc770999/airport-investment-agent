import messages from '@/common/messages/en.json';
import { ApiKeyForm } from './api-key-form';
import { ApiKeyPrivacy } from './api-key-privacy';

export function ApiKeyCard({ onSaved }: { onSaved: (providerName: string) => void }) {
  return (
    <section aria-labelledby="key-card-title" className="grid max-w-xl gap-4 surface rounded-2xl border bg-card p-6 text-start">
      <h2 id="key-card-title" className="text-3xl leading-none">{messages.chat.apiKey.add}</h2>
      <p>{messages.chat.apiKey.intro}</p>
      <ApiKeyForm onSaved={onSaved} />
      <ApiKeyPrivacy />
    </section>
  );
}
