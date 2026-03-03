import { describe, it, expect } from 'vitest';
import { computeSequenceAndLocktime } from '../rbf-locktime.js';
import type { Fixture } from '../types.js';

function makeFixture(overrides: Partial<Fixture>): Fixture {
  return {
    network: 'mainnet',
    utxos: [{ txid: '00'.repeat(32), vout: 0, value_sats: 100000, script_pubkey_hex: '0014' + '00'.repeat(20), script_type: 'p2wpkh' }],
    payments: [{ script_pubkey_hex: '0014' + '11'.repeat(20), script_type: 'p2wpkh', value_sats: 50000 }],
    change: { script_pubkey_hex: '0014' + '22'.repeat(20), script_type: 'p2wpkh' },
    fee_rate_sat_vb: 5,
    ...overrides,
  };
}

describe('computeSequenceAndLocktime', () => {
  it('should return 0xFFFFFFFF/0 when no RBF and no locktime', () => {
    const result = computeSequenceAndLocktime(makeFixture({}));
    expect(result.nSequence).toBe(0xFFFFFFFF);
    expect(result.nLockTime).toBe(0);
    expect(result.rbfSignaling).toBe(false);
    expect(result.locktimeType).toBe('none');
  });

  it('should return 0xFFFFFFFD/0 when RBF true, no locktime, no current_height', () => {
    const result = computeSequenceAndLocktime(makeFixture({ rbf: true }));
    expect(result.nSequence).toBe(0xFFFFFFFD);
    expect(result.nLockTime).toBe(0);
    expect(result.rbfSignaling).toBe(true);
    expect(result.locktimeType).toBe('none');
  });

  it('should use current_height for anti-fee-sniping when RBF true + current_height', () => {
    const result = computeSequenceAndLocktime(makeFixture({ rbf: true, current_height: 860000 }));
    expect(result.nSequence).toBe(0xFFFFFFFD);
    expect(result.nLockTime).toBe(860000);
    expect(result.rbfSignaling).toBe(true);
    expect(result.locktimeType).toBe('block_height');
  });

  it('should classify locktime 499999999 as block_height', () => {
    const result = computeSequenceAndLocktime(makeFixture({ locktime: 499999999 }));
    expect(result.nSequence).toBe(0xFFFFFFFE);
    expect(result.nLockTime).toBe(499999999);
    expect(result.locktimeType).toBe('block_height');
  });

  it('should classify locktime 500000000 as unix_timestamp', () => {
    const result = computeSequenceAndLocktime(makeFixture({ locktime: 500000000 }));
    expect(result.nSequence).toBe(0xFFFFFFFE);
    expect(result.nLockTime).toBe(500000000);
    expect(result.locktimeType).toBe('unix_timestamp');
  });

  it('should return 0xFFFFFFFD with locktime when both rbf and locktime set', () => {
    const result = computeSequenceAndLocktime(makeFixture({ rbf: true, locktime: 870000 }));
    expect(result.nSequence).toBe(0xFFFFFFFD);
    expect(result.nLockTime).toBe(870000);
    expect(result.rbfSignaling).toBe(true);
    expect(result.locktimeType).toBe('block_height');
  });

  it('should not signal RBF when rbf is explicitly false', () => {
    const result = computeSequenceAndLocktime(makeFixture({ rbf: false }));
    expect(result.nSequence).toBe(0xFFFFFFFF);
    expect(result.rbfSignaling).toBe(false);
  });
});
