import 'server-only';
import { StorageClient } from '@supabase/storage-js';
import { FilesNotConnectedError } from '@/common/errors/errors';
import { storageSettings } from './config';

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;

export const storageConnected = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);

export function fileStorage() {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new FilesNotConnectedError();
  return new StorageClient(`${SUPABASE_URL}/storage/v1`, { apikey: SUPABASE_SECRET_KEY }).from(storageSettings.bucket.name);
}
