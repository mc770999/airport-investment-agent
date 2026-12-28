import { CHAT_PATH } from '@/common/data/site-constants';
import type { AirportMessage } from '@/common/types/airport-message';

export const textOf = ({ parts }: AirportMessage) => parts.map((part) => (part.type === 'text' ? part.text : '')).join('');

export const conversationPath = (id: string) => `${CHAT_PATH}?${new URLSearchParams({ c: id })}`;
