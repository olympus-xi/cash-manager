export interface ClientActionResult {
  ok: boolean;
  error?: string;
}

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof (error as { digest?: unknown }).digest === 'string' &&
    (error as { digest: string }).digest.startsWith('NEXT_REDIRECT')
  );
}

export async function runClientAction<T extends ClientActionResult>(
  run: () => Promise<T>,
  fallbackMessage: string,
): Promise<ClientActionResult> {
  try {
    const result = await run();
    return result.ok
      ? { ok: true }
      : { ok: false, error: result.error ?? fallbackMessage };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return { ok: false, error: fallbackMessage };
  }
}
