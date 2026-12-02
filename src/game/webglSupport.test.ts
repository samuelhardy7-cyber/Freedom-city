import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createResilientWebGLRenderer,
  detectSoftwareGlFromContext,
  detectSoftwareGlFromRenderer,
  isSoftwareGlRendererString,
  WEBGL_CONTEXT_ATTEMPTS,
  WebGLContextUnavailableError,
} from './webglSupport';

test('isSoftwareGlRendererString detects common software renderers and ignores hardware GPUs', () => {
  assert.equal(isSoftwareGlRendererString('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'), true);
  assert.equal(isSoftwareGlRendererString('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareGlRendererString('Microsoft Basic Render Driver'), true);
  assert.equal(isSoftwareGlRendererString('ANGLE (Apple, Apple M2 Pro, OpenGL 4.1)'), false);
  assert.equal(isSoftwareGlRendererString('NVIDIA GeForce RTX 4070'), false);
  assert.equal(isSoftwareGlRendererString(''), false);
});

test('detectSoftwareGlFromContext reads GPU string without invoking loseContext', () => {
  let loseContextCalled = false;
  const fakeGl = {
    RENDERER: 0x1f01,
    getExtension(name: string) {
      if (name === 'WEBGL_lose_context') {
        loseContextCalled = true;
      }
      if (name === 'WEBGL_debug_renderer_info') {
        return { UNMASKED_RENDERER_WEBGL: 0x9246 };
      }
      return null;
    },
    getParameter(pname: number) {
      return pname === 0x9246 ? 'ANGLE (Google SwiftShader)' : 'WebKit WebGL';
    },
  };

  assert.equal(detectSoftwareGlFromContext(fakeGl), true);
  assert.equal(loseContextCalled, false);
  assert.equal(detectSoftwareGlFromRenderer({ getContext: () => fakeGl }), true);
  assert.equal(detectSoftwareGlFromContext(null), true);
});

test('createResilientWebGLRenderer falls back to non-AA default/low-power configs on failure', () => {
  const seenAttempts: Array<{ antialias: boolean; powerPreference: string }> = [];
  const res = createResilientWebGLRenderer((opts) => {
    seenAttempts.push({ antialias: opts.antialias, powerPreference: opts.powerPreference });
    if (opts.powerPreference === 'high-performance') {
      throw new Error('Error creating WebGL context.');
    }
    return { ok: true, opts };
  });

  assert.equal(res.usedFallback, true);
  assert.equal(res.attemptIndex, 2);
  assert.equal(res.options.antialias, false);
  assert.equal(res.options.powerPreference, 'default');
  assert.equal(seenAttempts.length, 3);
});

test('createResilientWebGLRenderer throws WebGLContextUnavailableError when all attempts fail', () => {
  assert.throws(
    () =>
      createResilientWebGLRenderer(() => {
        throw new Error('Reason: Web page caused context loss and was blocked');
      }),
    (err: unknown) => {
      assert.ok(err instanceof WebGLContextUnavailableError);
      assert.equal(err.causes.length, WEBGL_CONTEXT_ATTEMPTS.length);
      return true;
    },
  );
});
