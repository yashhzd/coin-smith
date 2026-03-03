import { describe, it, expect } from 'vitest';
import { getInputWeight, getOutputWeight, estimateVbytes, calculateMinFee, weightToVbytes } from '../fee-estimator.js';
import type { UTXO, OutputSpec } from '../types.js';

describe('getInputWeight', () => {
  it('should return 272 for p2wpkh', () => {
    expect(getInputWeight('p2wpkh')).toBe(272);
  });

  it('should return 592 for p2pkh', () => {
    expect(getInputWeight('p2pkh')).toBe(592);
  });

  it('should return 230 for p2tr', () => {
    expect(getInputWeight('p2tr')).toBe(230);
  });

  it('should return 364 for p2sh-p2wpkh', () => {
    expect(getInputWeight('p2sh-p2wpkh')).toBe(364);
  });

  it('should return 272 for p2wsh', () => {
    expect(getInputWeight('p2wsh')).toBe(272);
  });
});

describe('getOutputWeight', () => {
  it('should return 124 for p2wpkh output', () => {
    expect(getOutputWeight('p2wpkh')).toBe(124);
  });

  it('should return 172 for p2tr output', () => {
    expect(getOutputWeight('p2tr')).toBe(172);
  });
});

describe('weightToVbytes', () => {
  it('should ceil weight/4', () => {
    expect(weightToVbytes(400)).toBe(100);
    expect(weightToVbytes(401)).toBe(101);
    expect(weightToVbytes(403)).toBe(101);
  });
});

describe('estimateVbytes', () => {
  it('should calculate correct vbytes for basic p2wpkh tx', () => {
    const inputs: UTXO[] = [{
      txid: '1111111111111111111111111111111111111111111111111111111111111111',
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '00141111111111111111111111111111111111111111',
      script_type: 'p2wpkh',
    }];
    const outputs: OutputSpec[] = [
      { script_pubkey_hex: '00142121212121212121212121212121212121212121', script_type: 'p2wpkh', value_sats: 70000 },
      { script_pubkey_hex: '00143131313131313131313131313131313131313131', script_type: 'p2wpkh', value_sats: 29000 },
    ];
    const vbytes = estimateVbytes(inputs, outputs);
    // overhead: (4+1+1+4)*4 + 2 = 42, input: 272, outputs: 124*2 = 248, total weight = 562, vbytes = ceil(562/4) = 141
    expect(vbytes).toBe(141);
  });
});

describe('calculateMinFee', () => {
  it('should ceil vbytes * feeRate', () => {
    expect(calculateMinFee(141, 5)).toBe(705);
    expect(calculateMinFee(100, 3)).toBe(300);
    expect(calculateMinFee(141, 1.5)).toBe(212);
  });
});
