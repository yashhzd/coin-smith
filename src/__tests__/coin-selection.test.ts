import { describe, it, expect } from 'vitest';
import { selectCoins, InsufficientFundsError } from '../coin-selection.js';
import type { UTXO, OutputSpec, ChangeTemplate } from '../types.js';

function makeUTXO(value: number, type: 'p2wpkh' | 'p2tr' = 'p2wpkh'): UTXO {
  const id = Math.random().toString(16).slice(2).padEnd(64, '0');
  return {
    txid: id,
    vout: 0,
    value_sats: value,
    script_pubkey_hex: '0014' + '00'.repeat(20),
    script_type: type,
  };
}

const changeTemplate: ChangeTemplate = {
  script_pubkey_hex: '0014' + 'ff'.repeat(20),
  script_type: 'p2wpkh',
};

describe('selectCoins', () => {
  it('should select a single UTXO when sufficient', () => {
    const utxos = [makeUTXO(100000)];
    const payments: OutputSpec[] = [{ script_pubkey_hex: '0014' + 'aa'.repeat(20), script_type: 'p2wpkh', value_sats: 50000 }];
    const selected = selectCoins(utxos, payments, 5, changeTemplate);
    expect(selected).toHaveLength(1);
    expect(selected[0].value_sats).toBe(100000);
  });

  it('should select multiple UTXOs when needed', () => {
    const utxos = [makeUTXO(30000), makeUTXO(30000), makeUTXO(30000)];
    const payments: OutputSpec[] = [{ script_pubkey_hex: '0014' + 'aa'.repeat(20), script_type: 'p2wpkh', value_sats: 70000 }];
    const selected = selectCoins(utxos, payments, 2, changeTemplate);
    expect(selected.length).toBeGreaterThanOrEqual(2);
  });

  it('should respect max_inputs policy', () => {
    const utxos = [makeUTXO(10000), makeUTXO(10000), makeUTXO(10000), makeUTXO(50000)];
    const payments: OutputSpec[] = [{ script_pubkey_hex: '0014' + 'aa'.repeat(20), script_type: 'p2wpkh', value_sats: 40000 }];
    const selected = selectCoins(utxos, payments, 5, changeTemplate, { max_inputs: 2 });
    expect(selected.length).toBeLessThanOrEqual(2);
  });

  it('should throw InsufficientFundsError when not enough funds', () => {
    const utxos = [makeUTXO(1000)];
    const payments: OutputSpec[] = [{ script_pubkey_hex: '0014' + 'aa'.repeat(20), script_type: 'p2wpkh', value_sats: 50000 }];
    expect(() => selectCoins(utxos, payments, 5, changeTemplate)).toThrow(InsufficientFundsError);
  });

  it('should sort by value descending (greedy largest-first)', () => {
    const utxos = [makeUTXO(10000), makeUTXO(50000), makeUTXO(30000)];
    const payments: OutputSpec[] = [{ script_pubkey_hex: '0014' + 'aa'.repeat(20), script_type: 'p2wpkh', value_sats: 40000 }];
    const selected = selectCoins(utxos, payments, 5, changeTemplate);
    expect(selected[0].value_sats).toBe(50000);
  });
});
