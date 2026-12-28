import { fileStorage } from '@/server/infra/storage';
import { storageSettings } from '@/server/infra/config';

export async function saveFile(path: string, content: Buffer, contentType: string) {
  const { error } = await fileStorage().upload(path, content, { contentType });
  if (error) throw error;
}

export async function findNames(folder: string) {
  const { data, error } = await fileStorage().list(folder, { limit: storageSettings.list.maxEntries });
  if (error) throw error;
  return data.map(({ name }) => name);
}

export async function removeFiles(paths: string[]) {
  const { error } = await fileStorage().remove(paths);
  if (error) throw error;
}

export async function createDownloadUrl(path: string, name: string) {
  const { data, error } = await fileStorage().createSignedUrl(path, storageSettings.download.lifetimeSeconds, { download: name });
  if (error) throw error;
  return data.signedUrl;
}
