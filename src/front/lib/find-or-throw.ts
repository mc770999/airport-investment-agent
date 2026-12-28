export function findOrThrow<T>(list: readonly T[], isWanted: (item: T) => boolean): T {
  const index = list.findIndex(isWanted);
  if (index < 0) throw new Error('Data that must exist is missing');
  return list[index];
}
