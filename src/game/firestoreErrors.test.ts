import assert from 'node:assert/strict';
import test from 'node:test';
import { isFirestoreOfflineError } from './firestoreErrors';

test('isFirestoreOfflineError detects Firestore unavailable and offline client errors', () => {
  assert.equal(
    isFirestoreOfflineError(new Error('Failed to get document because the client is offline.')),
    true,
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'unavailable', message: 'The operation could not be completed' }),
    true,
  );
  assert.equal(
    isFirestoreOfflineError('Could not reach Cloud Firestore backend. Connection failed 1 times.'),
    true,
  );
  assert.equal(isFirestoreOfflineError(new Error('Failed to fetch')), true);
});

test('isFirestoreOfflineError returns false for permission-denied and validation errors', () => {
  assert.equal(
    isFirestoreOfflineError({
      code: 'permission-denied',
      message: 'Missing or insufficient permissions.',
    }),
    false,
  );
  assert.equal(isFirestoreOfflineError(new Error('Invalid document schema')), false);
  assert.equal(isFirestoreOfflineError(null), false);
});
