import { siteSettings } from '@/common/data/config';
import type { AirportMessage } from '@/common/types/airport-message';

export const textOf = ({ parts }: AirportMessage) => parts.map((part) => (part.type === 'text' ? part.text : '')).join('');

export const conversationPath = (id: string) => `${siteSettings.chat.path}?${new URLSearchParams({ c: id })}`;
