export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  if (code === 'unavailable') return true;

  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message || '').toLowerCase()
        : String(error || '').toLowerCase();

  return (
    message.includes('client is offline') ||
    message.includes('could not reach cloud firestore backend') ||
    message.includes('code=unavailable') ||
    message.includes('failed to get document because the client is offline') ||
    message.includes('network error') ||
    message.includes('failed to fetch')
  );
}
