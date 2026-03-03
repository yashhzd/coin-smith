import { describe, it, expect } from 'vitest';
import { validateFixture, ValidationError } from '../validator.js';

const validFixture = {
  network: 'mainnet',
  utxos: [
    {
      txid: '1111111111111111111111111111111111111111111111111111111111111111',
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '00141111111111111111111111111111111111111111',
      script_type: 'p2wpkh',
      address: 'bc1qtest',
    },
  ],
  payments: [
    {
      script_pubkey_hex: '00142121212121212121212121212121212121212121',
      script_type: 'p2wpkh',
      value_sats: 70000,
    },
  ],
  change: {
    script_pubkey_hex: '00143131313131313131313131313131313131313131',
    script_type: 'p2wpkh',
  },
  fee_rate_sat_vb: 5,
};

describe('validateFixture', () => {
  it('should accept a valid fixture', () => {
    const result = validateFixture(validFixture);
    expect(result.network).toBe('mainnet');
    expect(result.utxos).toHaveLength(1);
    expect(result.payments).toHaveLength(1);
  });

  it('should reject when a required field is missing', () => {
    const bad = { ...validFixture, network: undefined };
    expect(() => validateFixture(bad)).toThrow(ValidationError);
  });

  it('should reject an invalid txid hex', () => {
    const bad = {
      ...validFixture,
      utxos: [{ ...validFixture.utxos[0], txid: 'ZZZZ' }],
    };
    expect(() => validateFixture(bad)).toThrow(ValidationError);
  });

  it('should reject negative value_sats', () => {
    const bad = {
      ...validFixture,
      utxos: [{ ...validFixture.utxos[0], value_sats: -100 }],
    };
    expect(() => validateFixture(bad)).toThrow(ValidationError);
  });

  it('should reject empty utxos array', () => {
    const bad = { ...validFixture, utxos: [] };
    expect(() => validateFixture(bad)).toThrow(ValidationError);
  });

  it('should reject invalid fee_rate_sat_vb', () => {
    const bad = { ...validFixture, fee_rate_sat_vb: 0 };
    expect(() => validateFixture(bad)).toThrow(ValidationError);
  });
});
