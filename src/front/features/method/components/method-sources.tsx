type Link = { text: string; href: string };
type Source = { title: string; official: string; href: string; sentence: (string | Link)[]; line: string };
type Group = { title: string; note: string; sources: Source[] };

const SourceLink = ({ text, href }: Link) => (
  <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground">{text}</a>
);

export function MethodSources({ groups }: { groups: Group[] }) {
  return (
    <div className="grid gap-12">
      {groups.map(({ title, note, sources }) => (
        <div key={title}>
          <h3 className="text-2xl leading-none">{title}</h3>
          <p className="mt-2 mb-4 text-muted-foreground">{note}</p>
          <ul>
            {sources.map((source) => (
              <li key={source.title} className="grid gap-x-8 gap-y-2 border-t py-4 md:grid-cols-3">
                <div>
                  <h4 className="font-medium"><SourceLink text={source.title} href={source.href} /></h4>
                  <p className="text-sm text-muted-foreground">{source.official}</p>
                </div>
                <div className="max-w-2xl md:col-span-2">
                  <p>{source.sentence.map((part) => (typeof part === 'string' ? part : <SourceLink key={part.href} {...part} />))}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{source.line}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
