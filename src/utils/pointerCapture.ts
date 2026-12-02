export interface PointerCapturableElement {
  isConnected?: boolean;
  setPointerCapture?: (pointerId: number) => void;
  releasePointerCapture?: (pointerId: number) => void;
  hasPointerCapture?: (pointerId: number) => boolean;
}

/**
 * Safely calls setPointerCapture without throwing InvalidStateError when the pointer
 * is synthetic, inactive, disconnected, canceled, or unsupported by the current device/browser.
 */
export function safeSetPointerCapture(
  element: PointerCapturableElement | null | undefined,
  pointerId: number,
): boolean {
  if (
    !element ||
    element.isConnected === false ||
    typeof element.setPointerCapture !== 'function' ||
    !Number.isFinite(pointerId)
  ) {
    return false;
  }
  try {
    if (typeof element.hasPointerCapture === 'function' && element.hasPointerCapture(pointerId)) {
      return true;
    }
    element.setPointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

export function safeReleasePointerCapture(
  element: PointerCapturableElement | null | undefined,
  pointerId: number,
): void {
  if (
    !element ||
    element.isConnected === false ||
    typeof element.releasePointerCapture !== 'function' ||
    !Number.isFinite(pointerId)
  ) {
    return;
  }
  try {
    if (typeof element.hasPointerCapture === 'function' && !element.hasPointerCapture(pointerId)) {
      return;
    }
    element.releasePointerCapture(pointerId);
  } catch {
    // Ignore stale/inactive pointerId errors on release
  }
}
