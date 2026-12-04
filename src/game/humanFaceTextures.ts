import * as THREE from 'three';

export interface HumanFaceTextureSet {
  faceTintMap: THREE.CanvasTexture | null;
  femaleFaceTintMap: THREE.CanvasTexture | null;
  skinPoreBumpMap: THREE.CanvasTexture | null;
  irisDetailMap: THREE.CanvasTexture | null;
}

let cachedTextureSet: HumanFaceTextureSet | null = null;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function drawSoftEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  innerColor: string,
  outerColor: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function buildFaceTintTexture(feminine: boolean): THREE.CanvasTexture | null {
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const fctx = faceCanvas.getContext('2d');
  if (!fctx) return null;

  fctx.fillStyle = '#ffffff';
  fctx.fillRect(0, 0, 512, 512);

  // Warm forehead & T-zone radiance
  drawSoftEllipse(
    fctx,
    256,
    174,
    78,
    44,
    feminine ? 'rgba(255, 250, 246, 0.96)' : 'rgba(255, 249, 242, 0.92)',
    'rgba(255, 255, 255, 0)',
  );

  // Delicate orbital contour + upper lid warmth
  drawSoftEllipse(
    fctx,
    224,
    256,
    25,
    18,
    feminine ? 'rgba(234, 212, 222, 0.42)' : 'rgba(232, 222, 226, 0.34)',
    'rgba(255, 255, 255, 0)',
  );
  drawSoftEllipse(
    fctx,
    288,
    256,
    25,
    18,
    feminine ? 'rgba(234, 212, 222, 0.42)' : 'rgba(232, 222, 226, 0.34)',
    'rgba(255, 255, 255, 0)',
  );

  // Brow-bone & under-eye brightener
  drawSoftEllipse(fctx, 224, 232, 26, 9, 'rgba(255, 253, 248, 0.78)', 'rgba(255, 255, 255, 0)');
  drawSoftEllipse(fctx, 288, 232, 26, 9, 'rgba(255, 253, 248, 0.78)', 'rgba(255, 255, 255, 0)');

  // Natural rosy zygomatic cheek apples + nasal bridge glow
  drawSoftEllipse(
    fctx,
    204,
    294,
    feminine ? 40 : 36,
    feminine ? 28 : 25,
    feminine ? 'rgba(248, 172, 168, 0.62)' : 'rgba(248, 194, 184, 0.46)',
    'rgba(255, 255, 255, 0)',
  );
  drawSoftEllipse(
    fctx,
    308,
    294,
    feminine ? 40 : 36,
    feminine ? 28 : 25,
    feminine ? 'rgba(248, 172, 168, 0.62)' : 'rgba(248, 194, 184, 0.46)',
    'rgba(255, 255, 255, 0)',
  );
  drawSoftEllipse(fctx, 256, 286, 12, 18, 'rgba(252, 214, 204, 0.44)', 'rgba(255, 255, 255, 0)');

  // Soft temple & under-chin contour depth
  drawSoftEllipse(fctx, 168, 246, 28, 46, 'rgba(232, 224, 220, 0.28)', 'rgba(255, 255, 255, 0)');
  drawSoftEllipse(fctx, 344, 246, 28, 46, 'rgba(232, 224, 220, 0.28)', 'rgba(255, 255, 255, 0)');
  drawSoftEllipse(fctx, 256, 376, 84, 34, 'rgba(234, 224, 220, 0.24)', 'rgba(255, 255, 255, 0)');

  // Ultra-subtle organic skin variation
  let seed = feminine ? 5151 : 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1200; i++) {
    const px = Math.floor(rand() * 512);
    const py = Math.floor(rand() * 512);
    const shade = 244 + Math.floor(rand() * 12);
    fctx.fillStyle = `rgba(${shade}, ${shade - 3}, ${shade - 4}, 0.22)`;
    fctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(faceCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates and caches realistic human facial tonal shading, skin micro-pore bump map,
 * and radially striated iris textures. Aligned to SphereGeometry(r, w, h, Math.PI * 0.5, Math.PI * 2)
 * where u = 0.5 faces straight forward (-Z) and v = 0.5 aligns to the eye line.
 */
export function getSharedHumanFaceTextures(): HumanFaceTextureSet {
  if (cachedTextureSet) {
    return cachedTextureSet;
  }

  if (typeof document === 'undefined') {
    cachedTextureSet = {
      faceTintMap: null,
      femaleFaceTintMap: null,
      skinPoreBumpMap: null,
      irisDetailMap: null,
    };
    return cachedTextureSet;
  }

  const faceTintMap = buildFaceTintTexture(false);
  const femaleFaceTintMap = buildFaceTintTexture(true);

  // 2. Skin micro-pore bump map (256x256 grayscale)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d');
  let skinPoreBumpMap: THREE.CanvasTexture | null = null;

  if (bctx) {
    bctx.fillStyle = '#828282';
    bctx.fillRect(0, 0, 256, 256);
    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 6500; i++) {
      const x = Math.floor(rand() * 256);
      const y = Math.floor(rand() * 256);
      const v = 112 + Math.floor(rand() * 36);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, 1, 1);
    }
    skinPoreBumpMap = new THREE.CanvasTexture(bumpCanvas);
    skinPoreBumpMap.colorSpace = THREE.NoColorSpace;
    skinPoreBumpMap.wrapS = THREE.RepeatWrapping;
    skinPoreBumpMap.wrapT = THREE.RepeatWrapping;
    skinPoreBumpMap.repeat.set(2, 2);
    skinPoreBumpMap.needsUpdate = true;
  }

  // 3. Radially striated human iris texture (128x128)
  // Painted on neutral bright base so irisMat.color tints to hazel, blue, brown, green, etc.
  const irisCanvas = document.createElement('canvas');
  irisCanvas.width = 128;
  irisCanvas.height = 128;
  const ictx = irisCanvas.getContext('2d');
  let irisDetailMap: THREE.CanvasTexture | null = null;

  if (ictx) {
    ictx.fillStyle = '#ffffff';
    ictx.fillRect(0, 0, 128, 128);

    const cx = 64;
    const cy = 64;
    const baseGrad = ictx.createRadialGradient(cx, cy, 10, cx, cy, 62);
    baseGrad.addColorStop(0.0, '#1e293b');
    baseGrad.addColorStop(0.32, '#f8e6c8'); // warm inner collarette ring
    baseGrad.addColorStop(0.55, '#ffffff');
    baseGrad.addColorStop(0.84, '#b8c4d0');
    baseGrad.addColorStop(1.0, '#2a3342'); // dark limbal outer ring
    ictx.fillStyle = baseGrad;
    ictx.fillRect(0, 0, 128, 128);

    // Radial iris stroma fibers
    let seed = 7331;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 96; i++) {
      const ang = (i / 96) * Math.PI * 2 + (rand() - 0.5) * 0.05;
      const r0 = 16 + rand() * 8;
      const r1 = 50 + rand() * 10;
      const alpha = 0.14 + rand() * 0.24;
      ictx.strokeStyle = i % 3 === 0 ? `rgba(255,255,245,${alpha})` : `rgba(48,58,74,${alpha})`;
      ictx.lineWidth = 1.1;
      ictx.beginPath();
      ictx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ictx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ictx.stroke();
    }

    irisDetailMap = new THREE.CanvasTexture(irisCanvas);
    irisDetailMap.colorSpace = THREE.SRGBColorSpace;
    irisDetailMap.wrapS = THREE.ClampToEdgeWrapping;
    irisDetailMap.wrapT = THREE.ClampToEdgeWrapping;
    irisDetailMap.needsUpdate = true;
  }

  cachedTextureSet = {
    faceTintMap,
    femaleFaceTintMap,
    skinPoreBumpMap,
    irisDetailMap,
  };
  return cachedTextureSet;
}

/**
 * Pure helper mapping frontal head coordinates (centered at -Z) to normalized [0..1] UV space.
 * Useful for deterministic geometry verification and tests.
 */
export function computeFrontalHeadUv(nx: number, ny: number, nz: number): { u: number; v: number } {
  const phi = Math.atan2(nz, -nx); // Math.PI * 1.5 (-Math.PI/2) at -Z
  // Shift so straight ahead (-Z, where nx=0, nz=-1 -> atan2(-1, 0) = -PI/2) maps to u = 0.5
  let delta = phi + Math.PI * 0.5;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const u = clamp01(0.5 - delta / (Math.PI * 2));
  const v = clamp01(1 - Math.acos(Math.max(-1, Math.min(1, ny))) / Math.PI);
  return { u, v };
}
