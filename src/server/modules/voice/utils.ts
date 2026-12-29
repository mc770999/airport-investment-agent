import { createHmac } from 'node:crypto';

export const today = () => new Date().toISOString().slice(0, 10);

/** The network address is never saved: only a code of it, made with a secret, that is different each day. */
export const visitorCode = (address: string, day: string, secret: string) => createHmac('sha256', secret).update(`${day} ${address}`).digest('hex');
