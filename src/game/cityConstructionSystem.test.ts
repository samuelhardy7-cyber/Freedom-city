import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyOfflineCityWork,
  CITY_CONSTRUCTION_SITES,
  createConstructionWorkerNpcs,
  createInitialCityConstructionState,
  stepCityConstruction,
} from './cityConstructionSystem';

test('city construction advances over time and upgrades tiers on completion', () => {
  const t0 = 1_700_000_000_000;
  let state = createInitialCityConstructionState(t0);
  const initialPct = state.sites.site_coral_plaza.progressPct;

  const step = stepCityConstruction(state, 20, t0 + 20_000);
  assert.ok(step.state.sites.site_coral_plaza.progressPct > initialPct);
  assert.ok(step.state.totalWorkActions > 0);

  // Advance enough to complete at least one building stage
  const bigStep = stepCityConstruction(step.state, 300, t0 + 320_000);
  assert.ok(bigStep.state.totalBuildingsCompleted >= 1);
  assert.ok(bigStep.newlyCompletedSiteNames.length >= 1);
  assert.ok(bigStep.state.sites.site_coral_plaza.tier >= 2);
});

test('applyOfflineCityWork simulates NPC labor while player is away', () => {
  const t0 = 1_700_000_000_000;
  const state = createInitialCityConstructionState(t0);
  const awayMs = 15 * 60 * 1000; // 15 minutes offline
  const res = applyOfflineCityWork(state, t0 + awayMs);
  assert.ok(res.report !== null);
  assert.ok(res.report!.progressedPctTotal > 0);
  assert.ok(res.report!.summaryText.includes('pekerja NPC'));
  assert.ok(
    res.state.sites.site_coral_plaza.progressPct !== state.sites.site_coral_plaza.progressPct ||
      res.state.sites.site_coral_plaza.tier > state.sites.site_coral_plaza.tier,
  );
});

test('createConstructionWorkerNpcs stations 2 working NPCs per construction site', () => {
  const workers = createConstructionWorkerNpcs();
  assert.equal(workers.length, CITY_CONSTRUCTION_SITES.length * 2);
  for (const w of workers) {
    assert.equal(w.activity, 'working');
    assert.equal(w.isPaused, true);
    assert.ok(w.name && w.role);
  }
});
