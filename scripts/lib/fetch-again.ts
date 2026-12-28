import { routeSettings } from './config.ts';

export async function fetchAgain(address: string, options: RequestInit = {}) {
  const { maxAttempts, waitMs, timeoutMs } = routeSettings.request;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(address, { ...options, signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`${new URL(address).host} answered ${response.status}`);
      return { headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}
