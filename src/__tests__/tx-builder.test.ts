import { describe, it, expect } from 'vitest';
import { buildTransaction } from '../tx-builder.js';
import type { UTXO, OutputSpec, ChangeTemplate } from '../types.js';

const changeTemplate: ChangeTemplate = {
  script_pubkey_hex: '0014' + 'ff'.repeat(20),
  script_type: 'p2wpkh',
};

describe('buildTransaction', () => {
  it('should create a change output when leftover >= 546', () => {
    const inputs: UTXO[] = [{
      txid: '11'.repeat(32),
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '0014' + '11'.repeat(20),
      script_type: 'p2wpkh',
    }];
    const payments: OutputSpec[] = [{
      script_pubkey_hex: '0014' + 'aa'.repeat(20),
      script_type: 'p2wpkh',
      value_sats: 70000,
    }];

    const result = buildTransaction(inputs, payments, changeTemplate, 5);
    expect(result.hasChange).toBe(true);
    expect(result.changeValue).toBeGreaterThanOrEqual(546);
    expect(result.outputs).toHaveLength(2);
  });

  it('should skip change output when leftover is dust (send-all)', () => {
    const inputs: UTXO[] = [{
      txid: '33'.repeat(32),
      vout: 0,
      value_sats: 10000,
      script_pubkey_hex: '0014' + '33'.repeat(20),
      script_type: 'p2wpkh',
    }];
    const payments: OutputSpec[] = [{
      script_pubkey_hex: '0014' + '34'.repeat(20),
      script_type: 'p2wpkh',
      value_sats: 9000,
    }];

    const result = buildTransaction(inputs, payments, changeTemplate, 5);
    expect(result.hasChange).toBe(false);
    expect(result.changeValue).toBe(0);
    expect(result.outputs).toHaveLength(1);
  });

  it('should satisfy balance equation: inputs = outputs + fee', () => {
    const inputs: UTXO[] = [{
      txid: '11'.repeat(32),
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '0014' + '11'.repeat(20),
      script_type: 'p2wpkh',
    }];
    const payments: OutputSpec[] = [{
      script_pubkey_hex: '0014' + 'aa'.repeat(20),
      script_type: 'p2wpkh',
      value_sats: 70000,
    }];

    const result = buildTransaction(inputs, payments, changeTemplate, 5);
    const outputSum = result.outputs.reduce((s, o) => s + o.value_sats, 0);
    const inputSum = inputs.reduce((s, i) => s + i.value_sats, 0);
    expect(inputSum).toBe(outputSum + result.fee);
  });
});
