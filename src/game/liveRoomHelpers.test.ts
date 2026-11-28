import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFirestoreSessionSnapshot,
  generateNumericPinCode,
  hydrateRemoteAvatar,
  LIVE_ROOM_STALE_PLAYER_MS,
  normalizeAvatarMap,
  normalizeMovementState,
  sanitizeRoomCode,
  timestampToMillis,
  toLiveRoomIdentity,
  wrapYawRadians,
} from './liveRoomHelpers.ts';

test('sanitizeRoomCode & generateNumericPinCode produce valid Firestore room codes', () => {
  assert.equal(sanitizeRoomCode(' 482-910! '), '482910');
  assert.equal(sanitizeRoomCode('open_world'), 'OPEN_WORLD');

  for (let i = 0; i < 20; i++) {
    const pin = generateNumericPinCode();
    assert.match(pin, /^\d{6}$/);
  }
});

test('toLiveRoomIdentity enforces Firestore rule ID patterns for guest and authenticated users', () => {
  const guest = toLiveRoomIdentity(null, 'tab_123_abc:weird');
  assert.equal(guest.ownerUid, '');
  assert.ok(guest.playerId.startsWith('guest:'));
  assert.match(guest.playerDocId, /^guest_[a-zA-Z0-9_-]+$/);

  const authed = toLiveRoomIdentity('uidABC123', 'tab_ignored');
  assert.equal(authed.ownerUid, 'uidABC123');
  assert.equal(authed.playerId, 'uidABC123');
  assert.equal(authed.playerDocId, 'uidABC123');
});

test('wrapYawRadians keeps arbitrary yaw spins inside [-PI, PI]', () => {
  const wrapped = wrapYawRadians(Math.PI * 101 + 0.5);
  assert.ok(wrapped >= -Math.PI - 1e-9 && wrapped <= Math.PI + 1e-9);
  assert.equal(wrapYawRadians(Number.NaN), 0);
});

test('normalizeMovementState allows valid states and safely falls back on unknown', () => {
  assert.equal(normalizeMovementState('driving'), 'driving');
  assert.equal(normalizeMovementState('flying'), 'flying');
  assert.equal(normalizeMovementState('unknown_state'), 'idle');
});

test('normalizeAvatarMap strips undefined keys, caps count <= 24, and round-trips via hydrateRemoteAvatar', () => {
  const packed = normalizeAvatarMap({
    outfitId: 'metro_blazer',
    jacketColor: 0x112233,
    pantsColor: 0x223344,
    shoeColor: 0xfefefe,
    accessoryId: 'backpack',
    unlockedOutfits: ['street_runner', 'metro_blazer'],
    unlockedAccessories: ['none', 'backpack'],
    hatId: 'grad_cap',
    skinTone: 0xd99b72,
    glassesId: undefined,
  });

  const keys = Object.keys(packed);
  assert.ok(keys.length >= 5 && keys.length <= 24);
  for (const val of Object.values(packed)) {
    assert.notEqual(val, undefined);
  }
  assert.equal('glassesId' in packed, false);

  const hydrated = hydrateRemoteAvatar(packed);
  assert.equal(hydrated.outfitId, 'metro_blazer');
  assert.equal(hydrated.hatId, 'grad_cap');
  assert.equal(hydrated.skinTone, 0xd99b72);
  assert.deepEqual(hydrated.unlockedOutfits, ['street_runner']);
});

test('timestampToMillis handles Firestore Timestamps, plain objects, and fallback numbers', () => {
  assert.equal(timestampToMillis({ toMillis: () => 123456 }, 0), 123456);
  assert.equal(timestampToMillis({ seconds: 100, nanoseconds: 500_000_000 }, 0), 100_500);
  assert.equal(timestampToMillis(98765, 0), 98765);
  assert.equal(timestampToMillis(null, 42), 42);
});

test('buildFirestoreSessionSnapshot filters stale/offline players, assigns groups, sorts chat, and builds leaderboard', () => {
  const nowMs = 1_000_000;
  const snap = buildFirestoreSessionSnapshot({
    roomData: {
      joinCode: '654321',
      name: 'Room Nusantara',
      subject: 'IPS',
      questionSetId: 'set_city_core',
      maxPlayers: 30,
      durationMinutes: 60,
      objectives: 'Belajar bersama',
      status: 'active',
      hostName: 'Andi',
      createdAt: nowMs - 60_000,
      updatedAt: nowMs,
    },
    playerDocs: [
      {
        playerId: 'guest:andi',
        roomCode: '654321',
        ownerUid: '',
        displayName: 'Andi',
        x: 1,
        y: 0,
        z: 2,
        yaw: 0.4,
        movementState: 'walking',
        animState: 'walk',
        emoteSeq: 0,
        speed: 4,
        grounded: true,
        onStairs: false,
        onSeat: false,
        currentFloor: 1,
        currentActivity: 'Exploring',
        connectionStatus: 'online',
        questionsCompleted: 2,
        pointsEarned: 40,
        avatar: { outfitId: 'casual', jacketColor: 0x3b82f6, pantsColor: 0x1e293b, shoeColor: 0xf8fafc, accessoryId: 'none' },
        updatedAt: nowMs - 2000,
      },
      {
        playerId: 'guest:rina',
        roomCode: '654321',
        ownerUid: '',
        displayName: 'Rina',
        x: 5,
        y: 0,
        z: 8,
        yaw: 0,
        movementState: 'idle',
        animState: 'idle',
        emoteSeq: 0,
        speed: 0,
        grounded: true,
        onStairs: false,
        onSeat: false,
        currentFloor: 1,
        currentActivity: 'Exploring',
        connectionStatus: 'online',
        questionsCompleted: 3,
        pointsEarned: 80,
        avatar: { outfitId: 'sporty', jacketColor: 0xef4444, pantsColor: 0x1e293b, shoeColor: 0xf8fafc, accessoryId: 'none' },
        updatedAt: nowMs - 5000,
      },
      {
        playerId: 'guest:stale',
        roomCode: '654321',
        ownerUid: '',
        displayName: 'StaleUser',
        connectionStatus: 'online',
        updatedAt: nowMs - LIVE_ROOM_STALE_PLAYER_MS - 10_000,
      },
      {
        playerId: 'guest:left',
        roomCode: '654321',
        ownerUid: '',
        displayName: 'LeftUser',
        connectionStatus: 'offline',
        updatedAt: nowMs - 1000,
      },
    ],
    groupDocs: [
      {
        id: 'grp_1',
        roomCode: '654321',
        name: 'Tim Garuda',
        leaderPlayerId: 'guest:andi',
        memberPlayerIds: ['guest:andi', 'guest:rina'],
        createdAt: nowMs - 10_000,
        updatedAt: nowMs - 1000,
      },
    ],
    messageDocs: [
      {
        id: 'm2',
        roomCode: '654321',
        senderPlayerId: 'guest:rina',
        senderName: 'Rina',
        text: 'Halo semua!',
        redacted: false,
        createdAt: nowMs - 500,
      },
      {
        id: 'm1',
        roomCode: '654321',
        senderPlayerId: 'guest:andi',
        senderName: 'Andi',
        text: 'Selamat datang',
        redacted: false,
        createdAt: nowMs - 1500,
      },
    ],
    nowMs,
  });

  assert.equal(snap.session.joinCode, '654321');
  assert.equal(snap.onlineCount, 2);
  assert.equal(snap.players.length, 2);
  assert.equal(snap.players[0].groupName, 'Tim Garuda');
  assert.deepEqual(
    snap.recentChat?.map((m) => m.id),
    ['m1', 'm2'],
  );
  assert.equal(snap.challengeState?.leaderboard[0].displayName, 'Rina');
  assert.equal(snap.challengeState?.teamScores[0].totalKp, 120);
});
