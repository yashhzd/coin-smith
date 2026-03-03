import type { Fixture, SequenceLocktime } from './types.js';

export function computeSequenceAndLocktime(fixture: Fixture): SequenceLocktime {
  const rbf = fixture.rbf ?? false;
  const hasLocktime = fixture.locktime !== undefined;
  const hasCurrentHeight = fixture.current_height !== undefined;

  let nSequence: number;
  let nLockTime: number;

  if (!rbf && !hasLocktime) {
    nSequence = 0xFFFFFFFF;
    nLockTime = 0;
  } else if (!rbf && hasLocktime) {
    nSequence = 0xFFFFFFFE;
    nLockTime = fixture.locktime!;
  } else if (rbf && hasLocktime) {
    nSequence = 0xFFFFFFFD;
    nLockTime = fixture.locktime!;
  } else if (rbf && !hasLocktime && hasCurrentHeight) {
    // Anti-fee-sniping: use current_height as locktime
    nSequence = 0xFFFFFFFD;
    nLockTime = fixture.current_height!;
  } else {
    // rbf && !hasLocktime && !hasCurrentHeight
    nSequence = 0xFFFFFFFD;
    nLockTime = 0;
  }

  const rbfSignaling = nSequence <= 0xFFFFFFFD;

  let locktimeType: 'none' | 'block_height' | 'unix_timestamp';
  if (nLockTime === 0) {
    locktimeType = 'none';
  } else if (nLockTime < 500_000_000) {
    locktimeType = 'block_height';
  } else {
    locktimeType = 'unix_timestamp';
  }

  return { nSequence, nLockTime, rbfSignaling, locktimeType };
}
