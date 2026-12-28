export function MethodList({ items }: { items: string[] }) {
  return (
    <ul className="grid max-w-3xl gap-3">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
