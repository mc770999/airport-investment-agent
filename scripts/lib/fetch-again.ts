const TRIES = 4;
const WAIT_MS = 3000;

export async function fetchAgain(address: string, options: RequestInit & { timeout: number }): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(address, { ...options, signal: AbortSignal.timeout(options.timeout) });
      if (response.ok) return response;
      throw new Error(`${new URL(address).host} answered ${response.status}`);
    } catch (error) {
      if (attempt === TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS * attempt));
    }
  }
}
