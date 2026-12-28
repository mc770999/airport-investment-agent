import { loadSettings } from './config.ts';

type Options = RequestInit & { timeout: number; readBody?: boolean };

export async function fetchAgain(address: string, { timeout, readBody = false, ...options }: Options): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(address, { ...options, signal: AbortSignal.timeout(timeout) });
      if (!response.ok) throw new Error(`${new URL(address).host} answered ${response.status}`);
      return readBody ? new Response(await response.arrayBuffer(), response) : response;
    } catch (error) {
      if (attempt === loadSettings.retry.maxAttempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, loadSettings.retry.waitStepMs * attempt));
    }
  }
}
