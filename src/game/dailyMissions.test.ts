import assert from 'node:assert/strict';
import test from 'node:test';
import {
  claimDailyMissionReward,
  createDailyMissionsState,
  formatDailyCountdown,
  getDailyCycleInfo,
  mergeDailyMissionsState,
  recordDailyMissionProgress,
  syncDailyMissionsCycle,
} from './dailyMissions';

test('getDailyCycleInfo computes UTC 24h cycle and countdown formatting', () => {
  const t = Date.UTC(2026, 10, 30, 18, 30, 15);
  const info = getDailyCycleInfo(t);
  assert.equal(info.dayKey, '2026-11-30');
  assert.equal(info.resetAtMs, Date.UTC(2026, 11, 1, 0, 0, 0));
  assert.equal(formatDailyCountdown(info.remainingMs), '05:29:45');
});

test('daily missions track progress, award KP once on claim, and reset cleanly after 24h', () => {
  const day1 = Date.UTC(2026, 10, 30, 10, 0, 0);
  let state = createDailyMissionsState(day1);
  assert.equal(state.items.length, 4);

  // Progress quiz mission to completion
  const step1 = recordDailyMissionProgress(state, 'quiz_answer', 1, day1 + 1000);
  assert.equal(step1.newlyCompleted.length, 0);
  const step2 = recordDailyMissionProgress(step1.state, 'quiz_answer', 1, day1 + 2000);
  assert.equal(step2.newlyCompleted.length, 1);
  assert.equal(step2.newlyCompleted[0].id, 'daily_quiz_scholar');

  // Claim reward
  const claim = claimDailyMissionReward(step2.state, 'daily_quiz_scholar', day1 + 3000);
  assert.equal(claim.ok, true);
  assert.equal(claim.kpEarned, 30);
  assert.equal(claim.cashEarned, 140);
  assert.equal(claim.state.totalClaimedCount, 1);

  // Double-claim prevented
  const duplicateClaim = claimDailyMissionReward(claim.state, 'daily_quiz_scholar', day1 + 4000);
  assert.equal(duplicateClaim.ok, false);
  assert.equal(duplicateClaim.reason, 'already_claimed');

  // Next UTC day triggers automatic 24h reset while keeping totalClaimedCount
  const day2 = Date.UTC(2026, 11, 1, 0, 5, 0);
  const rolled = syncDailyMissionsCycle(claim.state, day2);
  assert.equal(rolled.didReset, true);
  assert.equal(rolled.state.dayKey, '2026-12-01');
  assert.equal(rolled.state.totalClaimedCount, 1);
  assert.equal(rolled.state.items.every((m) => m.progress === 0 && !m.claimed), true);
});

test('mergeDailyMissionsState preserves higher progress and claimed flags', () => {
  const now = Date.UTC(2026, 10, 30, 12, 0, 0);
  const local = recordDailyMissionProgress(createDailyMissionsState(now), 'npc_qa', 1, now).state;
  const remoteDone = recordDailyMissionProgress(createDailyMissionsState(now), 'npc_qa', 2, now).state;
  const remoteClaimed = claimDailyMissionReward(remoteDone, 'daily_npc_qa', now).state;

  const merged = mergeDailyMissionsState(local, remoteClaimed, now);
  const qa = merged.items.find((i) => i.id === 'daily_npc_qa')!;
  assert.equal(qa.progress, 2);
  assert.equal(qa.completed, true);
  assert.equal(qa.claimed, true);
});
