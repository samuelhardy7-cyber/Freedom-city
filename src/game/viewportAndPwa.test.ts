import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeStableCameraFov,
  shouldApplyRendererResize,
  type CameraFovMode,
} from './viewportUtils';
import { computeResponsiveJoystickMetrics } from './joystickUtils';
import { detectPwaEnvironment } from '../hooks/usePWAInstall';
import { computeFrontalHeadUv } from './humanFaceTextures';
import { createCharacterRig, createNpcRig } from './characterMesh';

test('computeStableCameraFov returns deterministic constant FOV across modes and compensates portrait viewports', () => {
  const modes: CameraFovMode[] = ['exterior', 'driving', 'air', 'interior', 'customize'];

  // Desktop & landscape phones share rock-solid baseline FOV per mode (no speed/sprint zoom pumping)
  for (const mode of modes) {
    const desktop = computeStableCameraFov(1440, 900, mode);
    const landscapePhone = computeStableCameraFov(844, 390, mode);
    assert.equal(desktop, landscapePhone, `Expected identical landscape FOV for mode ${mode}`);
    assert.ok(Number.isFinite(desktop) && desktop >= 50 && desktop <= 90);
  }

  // Portrait tablet & phone widen smoothly so horizontal scene framing is not cropped
  const desktopExterior = computeStableCameraFov(1440, 900, 'exterior');
  const tabletPortrait = computeStableCameraFov(768, 1024, 'exterior');
  const phonePortrait = computeStableCameraFov(390, 844, 'exterior');

  assert.ok(tabletPortrait > desktopExterior, 'Portrait tablet should widen slightly over desktop');
  assert.ok(phonePortrait > tabletPortrait, 'Narrow portrait phone should widen more than tablet');
  assert.ok(phonePortrait <= 76, 'Portrait FOV compensation stays comfortable without fisheye distortion');
});

test('shouldApplyRendererResize ignores 1px mobile address-bar jitter and accepts real resizes', () => {
  assert.equal(shouldApplyRendererResize(390, 844, 390, 845), false);
  assert.equal(shouldApplyRendererResize(390, 844, 391, 844), false);
  assert.equal(shouldApplyRendererResize(390, 844, 390, 846), true);
  assert.equal(shouldApplyRendererResize(390, 844, 844, 390), true);
  assert.equal(shouldApplyRendererResize(1440, 900, 80, 900), false);
  assert.equal(shouldApplyRendererResize(1440, 900, Number.NaN, 900), false);
});

test('computeResponsiveJoystickMetrics handles compact landscape, mobile portrait, tablet, and desktop cleanly', () => {
  const portrait = computeResponsiveJoystickMetrics(390, 844, true);
  assert.equal(portrait.orientation, 'portrait');
  assert.equal(portrait.compactLandscape, false);
  assert.equal(portrait.showTouchControls, true);

  const landscape = computeResponsiveJoystickMetrics(844, 390, true);
  assert.equal(landscape.orientation, 'landscape');
  assert.equal(landscape.compactLandscape, true);
  assert.equal(landscape.showTouchControls, true);
  assert.ok(landscape.padSizePx <= portrait.padSizePx);

  const tablet = computeResponsiveJoystickMetrics(768, 1024, true);
  assert.equal(tablet.orientation, 'portrait');
  assert.equal(tablet.showTouchControls, true);

  const desktop = computeResponsiveJoystickMetrics(1440, 900, false);
  assert.equal(desktop.orientation, 'landscape');
  assert.equal(desktop.showTouchControls, false);
});

test('detectPwaEnvironment identifies iOS Safari, Android Chrome, Desktop, and standalone install modes', () => {
  const iosSafari = detectPwaEnvironment(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    false,
    false,
  );
  assert.deepEqual(iosSafari, { isIOS: true, isAndroid: false, isMobile: true, isStandalone: false });

  const iosStandalone = detectPwaEnvironment(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)',
    false,
    true,
  );
  assert.equal(iosStandalone.isStandalone, true);
  assert.equal(iosStandalone.isIOS, true);

  const androidChrome = detectPwaEnvironment(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
    true,
    false,
  );
  assert.deepEqual(androidChrome, { isIOS: false, isAndroid: true, isMobile: true, isStandalone: true });

  const desktop = detectPwaEnvironment(
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    false,
    false,
  );
  assert.deepEqual(desktop, { isIOS: false, isAndroid: false, isMobile: false, isStandalone: false });
});

test('computeFrontalHeadUv aligns frontal -Z gaze to center UV (0.5, 0.5)', () => {
  const center = computeFrontalHeadUv(0, 0, -1);
  assert.ok(Math.abs(center.u - 0.5) < 1e-6, `Expected center u=0.5, got ${center.u}`);
  assert.ok(Math.abs(center.v - 0.5) < 1e-6, `Expected center v=0.5, got ${center.v}`);

  const crown = computeFrontalHeadUv(0, 1, 0);
  assert.ok(Math.abs(crown.v - 1) < 1e-6);

  const chin = computeFrontalHeadUv(0, -1, 0);
  assert.ok(Math.abs(chin.v - 0) < 1e-6);
});

test('createCharacterRig and all createNpcRig variants instantiate and dispose cleanly in headless Node', () => {
  const shadowTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);

  const playerRig = createCharacterRig(shadowTex, true);
  assert.ok(playerRig.faceSkinMat instanceof THREE.MeshPhysicalMaterial);
  assert.ok(playerRig.headGroup.children.length >= 12, 'Player head should include detailed facial anatomy');
  playerRig.updateFaceStyle('determined', 0xdca784, 'smile');
  playerRig.dispose();

  for (let variant = 0; variant < 6; variant += 1) {
    const npc = createNpcRig(variant, shadowTex, false);
    assert.ok(npc.head.children.length >= 10, `NPC variant ${variant} should include detailed facial parts`);
    npc.dispose();
  }

  shadowTex.dispose();
});
