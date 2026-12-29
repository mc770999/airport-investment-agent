export function isPossibleTotal<Key extends string>(keys: readonly Key[], chosen: Partial<Record<Key, number>>) {
  const given = keys.flatMap((key) => chosen[key] ?? []);
  const total = given.reduce((sum, value) => sum + value, 0);
  return given.length === keys.length ? Math.abs(total - 100) < 0.1 : total <= 100;
}
