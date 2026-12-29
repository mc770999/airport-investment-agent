export function MethodList({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
  const List = numbered ? 'ol' : 'ul';
  return (
    <List className={numbered ? 'grid list-decimal gap-3 pl-5' : 'grid list-disc gap-3 pl-5'}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </List>
  );
}
