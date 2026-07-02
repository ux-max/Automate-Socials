/**
 * Executes an async function with retries, exponential backoff, and random jitter.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 1000,
  backoffFactor = 2
): Promise<T> {
  let attempt = 0;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      if (attempt >= retries) {
        throw error;
      }
      
      // Exponential backoff: delay * (backoffFactor ^ attempt) + jitter
      const backoffDelay = delay * Math.pow(backoffFactor, attempt) + Math.random() * 200;
      console.warn(`[Retry] Attempt ${attempt} failed. Retrying in ${Math.round(backoffDelay)}ms. Error: ${error.message || error}`);
      await new Promise((resolve) => setTimeout(resolve, backoffDelay));
    }
  }
  throw new Error('Retry failed');
}

/**
 * A wrapper around global fetch that retries on 429 (Rate Limit) and 5xx (Server Error) responses.
 */
export async function fetchWithRetry(
  url: string | URL | Request,
  init?: RequestInit,
  retries = 3,
  delay = 1000,
  backoffFactor = 2
): Promise<Response> {
  return withRetry(
    async () => {
      const response = await fetch(url, init);
      if (!response.ok) {
        // Retry on transient statuses (429 Rate Limit and 5xx Server Errors)
        if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
          throw new Error(`Transient HTTP Error ${response.status}: ${response.statusText}`);
        }
      }
      return response;
    },
    retries,
    delay,
    backoffFactor
  );
}
