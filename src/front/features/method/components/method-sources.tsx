type Source = { name: string; use: string; href: string; months?: string };

export function MethodSources({ sources }: { sources: Source[] }) {
  return (
    <ul>
      {sources.map(({ name, use, href, months }) => (
        <li key={name} className="grid gap-x-8 gap-y-1 border-t py-4 first:border-t-0 first:pt-0 md:grid-cols-3">
          <a href={href} target="_blank" rel="noreferrer" className="justify-self-start underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground">{name}</a>
          <div className="text-muted-foreground md:col-span-2">
            <p>{use}</p>
            {months && <p className="mt-1 text-foreground">{months}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
