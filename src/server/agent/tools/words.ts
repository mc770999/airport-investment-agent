export const labelOf = ({ city, code }: { city: string; code: string }) => `${city} (${code})`;
export const listOf = (items: string[]) => new Intl.ListFormat('en-US').format(items);
export const monthOf = (day: string) => new Date(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
