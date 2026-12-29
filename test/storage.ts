export const files = new Map<string, Uint8Array>();
export const storage = { failing: false };
export const storageConnected = true;

const answer = <T>(data: T) => (storage.failing ? { data: null, error: new Error('internal detail of the storage') } : { data, error: null });

export const fileStorage = () => ({
  upload: async (path: string, content: Uint8Array) => {
    if (!storage.failing) files.set(path, content);
    return answer({ path });
  },
  list: async (folder: string) => {
    const inside = [...files.keys()].filter((path) => path.startsWith(`${folder}/`)).map((path) => path.slice(folder.length + 1).split('/')[0]);
    return answer([...new Set(inside)].map((name) => ({ name })));
  },
  remove: async (paths: string[]) => {
    if (!storage.failing) paths.forEach((path) => files.delete(path));
    return answer([]);
  },
  createSignedUrl: async (path: string, seconds: number, { download }: { download: string }) =>
    files.has(path) ? answer({ signedUrl: `https://storage.invalid/${path}?for=${seconds}&download=${download}` }) : { data: null, error: new Error('not found') },
});

