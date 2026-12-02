export interface WebGLContextAttemptOptions {
  antialias: boolean;
  powerPreference: 'high-performance' | 'default' | 'low-power';
  failIfMajorPerformanceCaveat?: boolean;
  preserveDrawingBuffer?: boolean;
}

export const WEBGL_CONTEXT_ATTEMPTS: readonly WebGLContextAttemptOptions[] = [
  { antialias: true, powerPreference: 'high-performance' },
  { antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false },
  { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
  {
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: false,
    preserveDrawingBuffer: false,
  },
];

export const SOFTWARE_GL_PATTERN = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|mesa offscreen/i;

export class WebGLContextUnavailableError extends Error {
  public readonly causes: string[];

  constructor(message: string, causes: string[] = []) {
    super(message);
    this.name = 'WebGLContextUnavailableError';
    this.causes = causes;
  }
}

export interface MinimalWebGLContextLike {
  RENDERER: number;
  getExtension(name: string): { UNMASKED_RENDERER_WEBGL?: number } | null;
  getParameter(pname: number): unknown;
}

export function isSoftwareGlRendererString(gpuName: string): boolean {
  if (!gpuName) return false;
  return SOFTWARE_GL_PATTERN.test(gpuName);
}

/**
 * Inspects an already-created WebGL context without allocating a disposable canvas
 * or calling WEBGL_lose_context.loseContext() (which triggers Chromium's per-origin
 * WebGL context-loss blocklist after repeated loads).
 */
export function detectSoftwareGlFromContext(
  gl: MinimalWebGLContextLike | null | undefined,
): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext && typeof ext.UNMASKED_RENDERER_WEBGL === 'number'
      ? ext.UNMASKED_RENDERER_WEBGL
      : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return isSoftwareGlRendererString(gpu);
  } catch {
    return false;
  }
}

export function detectSoftwareGlFromRenderer(
  renderer: { getContext?: () => unknown } | null | undefined,
): boolean {
  if (!renderer || typeof renderer.getContext !== 'function') {
    return false;
  }
  try {
    const gl = renderer.getContext() as MinimalWebGLContextLike | null | undefined;
    return detectSoftwareGlFromContext(gl);
  } catch {
    return false;
  }
}

export interface ResilientRendererResult<T> {
  renderer: T;
  attemptIndex: number;
  usedFallback: boolean;
  options: WebGLContextAttemptOptions;
}

export function createResilientWebGLRenderer<T>(
  factory: (options: WebGLContextAttemptOptions) => T,
  attempts: readonly WebGLContextAttemptOptions[] = WEBGL_CONTEXT_ATTEMPTS,
): ResilientRendererResult<T> {
  const causes: string[] = [];

  for (let i = 0; i < attempts.length; i++) {
    const options = attempts[i];
    try {
      const renderer = factory(options);
      if (renderer) {
        return {
          renderer,
          attemptIndex: i,
          usedFallback: i > 0,
          options,
        };
      }
      causes.push(`Attempt ${i + 1}: renderer returned null`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      causes.push(`Attempt ${i + 1} (${options.powerPreference}, aa=${options.antialias}): ${msg}`);
    }
  }

  throw new WebGLContextUnavailableError(
    'Konteks grafis 3D (WebGL) tidak dapat dibuat atau sedang diblokir sementara oleh browser.',
    causes,
  );
}
