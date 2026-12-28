import { ApiKeyForm } from './api-key-form';
import { ApiKeyPrivacy } from './api-key-privacy';

export function ApiKeyCard({ onSaved }: { onSaved: (providerName: string) => void }) {
  return (
    <section aria-labelledby="key-card-title" className="grid max-w-xl gap-4 rounded-2xl bg-background p-6 text-start">
      <h2 id="key-card-title" className="text-3xl leading-none">Add your API key</h2>
      <p>Choose your AI provider and paste a key. Your question will be sent as soon as the key is saved.</p>
      <ApiKeyForm onSaved={onSaved} />
      <ApiKeyPrivacy />
    </section>
  );
}
