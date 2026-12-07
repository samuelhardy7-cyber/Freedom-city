import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BILLBOARD_PRESETS,
  CITY_BILLBOARDS,
  findNearestBillboard,
  loadBillboardStore,
  saveBillboardStore,
  setBillboardEntry,
} from './billboardSystem';
import { RAIL_STATIONS } from './transitNetwork';
import { CITY_LAYOUT, getGroundHeightAt, isOverDryLand } from './worldData';

test('city billboards sit on clear dry sidewalks without overlapping buildings, vehicles, or rail stations', () => {
  assert.equal(CITY_BILLBOARDS.length, 9);
  assert.ok(BILLBOARD_PRESETS.some((p) => p.id === 'kampus_nusantara'));
  assert.ok(BILLBOARD_PRESETS.some((p) => p.id === 'pangkalan_militer'));

  for (const bb of CITY_BILLBOARDS) {
    assert.equal(isOverDryLand(bb.x, bb.z), true, `${bb.id} must stand on dry land`);
    const groundY = getGroundHeightAt(bb.x, bb.z);
    assert.ok(groundY >= 0.1, `${bb.id} must be above road level`);

    for (const col of CITY_LAYOUT.colliders) {
      const overlaps =
        bb.x + 1.2 > col.minX &&
        bb.x - 1.2 < col.maxX &&
        bb.z + 0.7 > col.minZ &&
        bb.z - 0.7 < col.maxZ;
      assert.equal(overlaps, false, `${bb.id} overlaps collider ${col.id}`);
    }

    for (const st of RAIL_STATIONS) {
      const dist = Math.hypot(bb.x - st.entranceX, bb.z - st.entranceZ);
      assert.ok(dist > 4.2, `${bb.id} too close to station ${st.id}`);
    }
  }
});

test('billboard persistence store saves custom image URLs and finds nearest billboard', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  const s0 = loadBillboardStore(mockStorage);
  const s1 = setBillboardEntry(s0, 'bb_avenue_plaza', {
    title: 'PROMO KOTA BARU',
    imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    presetId: 'zoo_promo',
  });
  saveBillboardStore(s1, mockStorage);

  const reloaded = loadBillboardStore(mockStorage);
  assert.equal(reloaded.bb_avenue_plaza.title, 'PROMO KOTA BARU');
  assert.equal(reloaded.bb_avenue_plaza.imageDataUrl, 'data:image/png;base64,iVBORw0KGgo=');

  const near = findNearestBillboard(14.5, 0.14, -7.8);
  assert.ok(near);
  assert.equal(near.spec.id, 'bb_avenue_plaza');
});
