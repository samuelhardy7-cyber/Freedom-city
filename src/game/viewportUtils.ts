export type CameraFovMode = 'exterior' | 'interior' | 'driving' | 'air' | 'customize';

const BASE_FOV_BY_MODE: Record<CameraFovMode, number> = {
  exterior: 62,
  driving: 64,
  air: 66,
  interior: 72,
  customize: 56,
};

/**
 * Computes a rock-solid vertical FOV tuned for the current viewport aspect ratio
 * and gameplay camera mode. Deliberately ignores movement speed or sprint state so
 * the console never pumps, zooms in, or zooms out unexpectedly while playing.
 */
export function computeStableCameraFov(
  width: number,
  height: number,
  mode: CameraFovMode = 'exterior',
): number {
  const safeW = Math.max(240, Number.isFinite(width) ? width : 1280);
  const safeH = Math.max(240, Number.isFinite(height) ? height : 720);
  const aspect = safeW / safeH;
  const base = BASE_FOV_BY_MODE[mode];

  if (aspect >= 1.1) {
    return base;
  }

  // Smoothly widen vertical FOV on portrait phones/tablets so horizontal view stays natural
  const portraitRatio = Math.max(0, Math.min(1, (1.1 - aspect) / 0.65));
  return Math.round((base + portraitRatio * 12) * 10) / 10;
}

/**
 * Guards WebGL renderer resize against sub-pixel / 1px mobile address-bar jitter.
 */
export function shouldApplyRendererResize(
  prevWidth: number,
  prevHeight: number,
  nextWidth: number,
  nextHeight: number,
): boolean {
  if (!Number.isFinite(nextWidth) || !Number.isFinite(nextHeight)) return false;
  if (nextWidth < 100 || nextHeight < 100) return false;
  return (
    Math.abs(Math.round(nextWidth) - Math.round(prevWidth)) >= 2 ||
    Math.abs(Math.round(nextHeight) - Math.round(prevHeight)) >= 2
  );
}
