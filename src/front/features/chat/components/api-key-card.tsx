import { AI_PROVIDER } from '@/common/data/ai-provider';
import { ApiKeyForm } from './api-key-form';
import { ApiKeyPrivacy } from './api-key-privacy';

export function ApiKeyCard({ onSaved }: { onSaved: () => void }) {
  return (
    <section aria-labelledby="key-card-title" className="grid max-w-xl gap-4 rounded-2xl bg-background p-6 text-start">
      <h2 id="key-card-title" className="text-3xl leading-none">Add your {AI_PROVIDER.name} key</h2>
      <p>The advisor needs a key to answer. Your question will be sent as soon as the key is saved.</p>
      <ApiKeyForm onSaved={onSaved} />
      <ApiKeyPrivacy />
    </section>
  );
}
