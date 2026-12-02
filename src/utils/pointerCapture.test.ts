import test from 'node:test';
import assert from 'node:assert/strict';
import { safeReleasePointerCapture, safeSetPointerCapture } from './pointerCapture';

test('safeSetPointerCapture catches InvalidStateError and handles unsupported/synthetic pointers gracefully', () => {
  assert.equal(safeSetPointerCapture(null, 1), false);
  assert.equal(safeSetPointerCapture(undefined, 1), false);
  assert.equal(safeSetPointerCapture({}, 1), false);
  assert.equal(
    safeSetPointerCapture(
      {
        setPointerCapture: () => {
          throw new DOMException('InvalidStateError', 'InvalidStateError');
        },
      },
      7,
    ),
    false,
  );
  assert.equal(
    safeSetPointerCapture(
      {
        setPointerCapture: () => {},
      },
      Number.NaN,
    ),
    false,
  );
  let disconnectedCalled = false;
  assert.equal(
    safeSetPointerCapture(
      {
        isConnected: false,
        setPointerCapture: () => {
          disconnectedCalled = true;
        },
      },
      2,
    ),
    false,
  );
  assert.equal(disconnectedCalled, false);

  let capturedId: number | null = null;
  let releasedId: number | null = null;
  const mockEl = {
    hasPointerCapture: (id: number) => capturedId === id,
    setPointerCapture: (id: number) => {
      capturedId = id;
    },
    releasePointerCapture: (id: number) => {
      releasedId = id;
      capturedId = null;
    },
  };

  assert.equal(safeSetPointerCapture(mockEl, 4), true);
  assert.equal(capturedId, 4);
  safeReleasePointerCapture(mockEl, 4);
  assert.equal(releasedId, 4);
  assert.equal(capturedId, null);

  // Releasing when not captured or throwing should never throw
  safeReleasePointerCapture(
    {
      hasPointerCapture: () => true,
      releasePointerCapture: () => {
        throw new DOMException('InvalidStateError', 'InvalidStateError');
      },
    },
    9,
  );
});
