import type { MessageFolder } from '@/common/types/file';

const FALLBACK_NAME = 'file';

export const folderPath = ({ conversationId, messageId }: MessageFolder) => `${conversationId}/${messageId}`;

export function fileName(name: string, type: string) {
  const plain = name.toLowerCase().replace(new RegExp(`\\.${type}$`), '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${plain || FALLBACK_NAME}.${type}`;
}

export const shownName = (storedName: string) => storedName.slice(storedName.indexOf('_') + 1);

export const sizeText = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
