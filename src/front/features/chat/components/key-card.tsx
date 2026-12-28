import { KeyForm } from './key-form';
import { KeyPrivacy } from './key-privacy';

export function KeyCard({ onSaved }: { onSaved: () => void }) {
  return (
    <section aria-labelledby="key-card-title" className="grid max-w-xl gap-4 rounded-2xl bg-background p-6 text-start">
      <h2 id="key-card-title" className="text-3xl leading-none">Add your Gemini key</h2>
      <p>The advisor needs a key to answer. Your question will be sent as soon as the key is saved.</p>
      <KeyForm onSaved={onSaved} />
      <KeyPrivacy />
    </section>
  );
}
