import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicQuestionPayload,
  buildQuestionSetPayload,
  buildSubjectPayload,
  buildTeacherConfigPayload,
  buildTeacherQuestionPayload,
  buildUserProfileCreatePayload,
  buildUserProfileUpdatePayload,
  splitIntoBatchChunks,
} from './firestorePayloads';

test('buildUserProfileCreatePayload clamps lengths and rejects invalid uid or empty email', () => {
  assert.equal(
    buildUserProfileCreatePayload({
      uid: 'bad/uid',
      email: 'student@example.com',
      role: 'student',
    }),
    null,
  );
  assert.equal(
    buildUserProfileCreatePayload({
      uid: 'z3os9bdkp0en08vdYLlstuxrh7T2',
      email: '',
      role: 'teacher',
    }),
    null,
  );

  const payload = buildUserProfileCreatePayload({
    uid: 'z3os9bdkp0en08vdYLlstuxrh7T2',
    displayName: '  ',
    email: 'samuelhardy7@gmail.com',
    photoURL: 'https://example.com/' + 'a'.repeat(600),
    role: 'teacher',
  });
  assert.ok(payload);
  assert.equal(payload.displayName, 'samuelhardy7');
  assert.equal(payload.photoURL.length, 512);
  assert.equal(payload.role, 'teacher');
});

test('buildUserProfileUpdatePayload provides non-empty fallback displayName', () => {
  const payload = buildUserProfileUpdatePayload({
    displayName: '',
    email: 'explorer@school.edu',
    photoURL: null,
  });
  assert.equal(payload.displayName, 'explorer');
  assert.equal(payload.photoURL, '');
});

test('buildPublicQuestionPayload strictly omits correctAnswer and explanation', () => {
  const pub = buildPublicQuestionPayload({
    id: 'q_test_1',
    subjectId: 'subj_math',
    subjectName: 'Math',
    topic: '',
    type: 'multiple_choice',
    questionText: '2 + 2 = ?',
    optionA: '3',
    optionB: '4',
    optionC: '5',
    optionD: '6',
    correctAnswer: 'B',
    explanation: '2 plus 2 equals 4',
    difficulty: 'easy',
    points: 20,
    buildingCategory: 'any',
    floorPlacement: 25,
    placementScope: 'both',
    targetBuildingId: 'bad building id!',
    questionSetId: 'set_1',
    status: 'active',
    createdAt: 1,
    updatedAt: 1,
  });

  assert.equal('correctAnswer' in pub, false);
  assert.equal('explanation' in pub, false);
  assert.equal(pub.topic, 'General');
  assert.equal(pub.floorPlacement, null);
  assert.equal(pub.targetBuildingId, null);

  const teacherQ = buildTeacherQuestionPayload(
    {
      id: 'q_test_1',
      subjectId: 'subj_math',
      subjectName: 'Math',
      topic: 'Arithmetic',
      type: 'multiple_choice',
      questionText: '2 + 2 = ?',
      optionA: '3',
      optionB: '4',
      optionC: '',
      optionD: '',
      correctAnswer: 'B',
      explanation: '2 plus 2 equals 4',
      difficulty: 'easy',
      points: 999999,
      buildingCategory: 'business',
      floorPlacement: 22,
      placementScope: 'indoor',
      targetBuildingId: 'freedom_tower',
      questionSetId: 'set_1',
      status: 'active',
      createdAt: 1,
      updatedAt: 1,
    },
    'teacher_uid_1',
  );
  assert.equal(teacherQ.points, 10000);
  assert.equal(teacherQ.floorPlacement, 22);
  assert.equal(teacherQ.targetBuildingId, 'freedom_tower');
});

test('buildSubjectPayload, buildQuestionSetPayload, buildTeacherConfigPayload, and batch chunking enforce limits', () => {
  const subj = buildSubjectPayload({
    id: 'subj_sci',
    name: 'Science',
    color: '#22c55e',
    topics: Array.from({ length: 80 }, (_, idx) => `Topic ${idx}`),
  });
  assert.equal(subj.topics.length, 50);
  assert.equal(subj.visibility, 'public');

  const qSet = buildQuestionSetPayload({
    id: 'set_1',
    name: 'Set 1',
    description: 'x'.repeat(500),
    isActive: true,
    createdAt: 1,
  });
  assert.equal(qSet.description.length, 400);

  const cfg = buildTeacherConfigPayload({
    allowRetryOnWrong: true,
    awardCityCashBonus: true,
    cashPerPoint: 50,
    showExplanationOnWrong: false,
  });
  assert.equal(cfg.cashPerPoint, 20);
  assert.equal(cfg.visibility, 'public');

  const chunks = splitIntoBatchChunks(Array.from({ length: 910 }, (_, i) => i), 450);
  assert.deepEqual(
    chunks.map((c) => c.length),
    [450, 450, 10],
  );
});
