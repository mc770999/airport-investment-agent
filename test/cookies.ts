export type SetCookie = { name: string; value: string; options: Record<string, unknown> };

export const jar = new Map<string, string>();
export const setCookies: SetCookie[] = [];

export const cookies = async () => ({
  get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
  set: (name: string, value: string, options: Record<string, unknown>) => {
    jar.set(name, value);
    setCookies.push({ name, value, options });
  },
});
