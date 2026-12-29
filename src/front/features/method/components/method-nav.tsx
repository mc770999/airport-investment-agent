import messages from '@/common/messages/en.json';

export function MethodNav({ links }: { links: { id: string; title: string }[] }) {
  return (
    <nav aria-label={messages.method.navigation} className="pb-12">
      <ul className="flex flex-wrap gap-2">
        {links.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} className="inline-block rounded-full border px-4 py-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">{title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
