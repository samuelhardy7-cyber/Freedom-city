import test from 'node:test';
import assert from 'node:assert/strict';
import { assignNpcPersona, findNearestTalkableNpc, stepNpcAutonomousMind } from './npcMind';
import type { NpcState } from './types';

function makeNpc(overrides: Partial<NpcState> = {}): NpcState {
  return {
    id: 'npc_test_0',
    variant: 1,
    x: 10,
    y: 0,
    z: 10,
    yaw: 0,
    speed: 1.2,
    gaitPhase: 0,
    loopIndex: 0,
    waypointIndex: 1,
    pauseTimer: 0,
    walkDistanceSincePause: 0,
    nextPauseDistance: 10,
    isPaused: false,
    activity: 'walk',
    ...overrides,
  };
}

test('assignNpcPersona deterministically assigns identity, role, mood, goal, and thought', () => {
  const a = makeNpc({ id: 'npc_0_0', variant: 0 });
  const b = makeNpc({ id: 'npc_0_0', variant: 0 });
  assignNpcPersona(a);
  assignNpcPersona(b);

  assert.ok(a.name && a.name.length > 2);
  assert.ok(a.role && a.role.length > 2);
  assert.ok(a.currentThought && a.currentThought.length > 8);
  assert.equal(a.name, b.name);
  assert.equal(a.role, b.role);
  assert.equal(a.currentGoal, b.currentGoal);
});

test('stepNpcAutonomousMind updates thoughts & goals autonomously based on weather, time, and proximity', () => {
  const npc = makeNpc();
  assignNpcPersona(npc);

  npc.thoughtTimer = 0.01;
  stepNpcAutonomousMind(
    npc,
    {
      cityName: 'Liberty Metro',
      districtName: 'Downtown',
      weather: 'rainy',
      timeOfDay: 'siang',
      playerDistance: 12,
    },
    0.05,
  );
  assert.equal(npc.currentGoal, 'ponder_weather');
  assert.ok(npc.currentThought?.toLowerCase().includes('hujan'));

  npc.thoughtTimer = 0.01;
  stepNpcAutonomousMind(
    npc,
    {
      cityName: 'Liberty Metro',
      districtName: 'Downtown',
      weather: 'sunny',
      timeOfDay: 'malam',
      playerDistance: 2.5,
    },
    0.05,
  );
  assert.equal(npc.currentGoal, 'greet_passerby');
  assert.equal(npc.mood, 'friendly');
});

test('talking NPC pauses autonomous thought overrides while conversing and findNearestTalkableNpc respects range/floor', () => {
  const npcA = makeNpc({ id: 'npc_a', x: 1, y: 0, z: 1, isTalkingToPlayer: true, currentThought: 'Locked thought' });
  const npcUpperFloor = makeNpc({ id: 'npc_b', x: 0.4, y: 3.6, z: 0.4 });
  assignNpcPersona(npcA);
  assignNpcPersona(npcUpperFloor);

  npcA.thoughtTimer = 0;
  stepNpcAutonomousMind(
    npcA,
    {
      cityName: 'Emerald Bay',
      districtName: 'Bay Marina',
      weather: 'foggy',
      timeOfDay: 'sore',
      playerDistance: 1.5,
    },
    0.05,
  );
  assert.equal(npcA.currentThought, 'Locked thought');

  const hit = findNearestTalkableNpc(0, 0, 0, [npcA, npcUpperFloor], 2.75);
  assert.ok(hit);
  assert.equal(hit.npc.id, 'npc_a');
});
