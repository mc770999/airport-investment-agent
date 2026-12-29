import { type ChatStatus, isStaticToolUIPart } from 'ai';
import type { KeyboardEvent } from 'react';
import { siteSettings } from '@/common/data/config';
import { fillText } from '@/common/lib/fill-text';
import messages from '@/common/messages/en.json';
import type { AirportMessage } from '@/common/types/airport-message';

export const textOf = ({ parts }: AirportMessage) => parts.map((part) => (part.type === 'text' ? part.text : '')).join('');

export const conversationPath = (id: string) => `${siteSettings.chat.path}?${new URLSearchParams({ c: id })}`;

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export function shortTime(sentAt: Date, now = new Date()) {
  const daysAgo = Math.round((startOfDay(now) - startOfDay(sentAt)) / DAY_MS);
  if (daysAgo > 0) return new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' }).format(-daysAgo, 'day');
  return fillText(messages.chat.today, { time: sentAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) });
}

export const hasShownPart = ({ parts }: AirportMessage) => parts.some((part) => (part.type === 'text' ? part.text !== '' : part.type === 'data-apiKey' || isStaticToolUIPart(part)));

const isFile = (part: AirportMessage['parts'][number]) => isStaticToolUIPart(part) && part.state === 'output-available' && part.output.ok && part.output.data.kind === 'file';

export const partsInShownOrder = ({ parts }: AirportMessage) => parts.map((part, key) => ({ part, key })).sort((a, b) => Number(isFile(a.part)) - Number(isFile(b.part)));

export function recordingTime(durationMs: number) {
  const seconds = Math.floor(durationMs / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function waitsForAnswer(messages: AirportMessage[], status: ChatStatus) {
  if (status !== 'streaming') return status === 'submitted';
  const last = messages[messages.length - 1];
  return last.role === 'user' || !hasShownPart(last);
}

export function sendOnEnter(e: KeyboardEvent<HTMLTextAreaElement>) {
  if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
}
