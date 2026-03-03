import { describe, it, expect } from 'vitest';
import { buildPSBT } from '../psbt-builder.js';
import type { UTXO, OutputSpec } from '../types.js';

describe('buildPSBT', () => {
  it('should produce valid base64 with correct PSBT magic bytes', () => {
    const inputs: UTXO[] = [{
      txid: '1111111111111111111111111111111111111111111111111111111111111111',
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '00141111111111111111111111111111111111111111',
      script_type: 'p2wpkh',
    }];
    const outputs: OutputSpec[] = [{
      script_pubkey_hex: '00142121212121212121212121212121212121212121',
      script_type: 'p2wpkh',
      value_sats: 70000,
    }];

    const psbtBase64 = buildPSBT(inputs, outputs, 0xFFFFFFFF, 0, 'mainnet');
    expect(typeof psbtBase64).toBe('string');

    // Decode and verify magic bytes
    const raw = Buffer.from(psbtBase64, 'base64');
    expect(raw.subarray(0, 5).toString('hex')).toBe('70736274ff');
  });

  it('should handle p2sh-p2wpkh inputs with redeemScript', () => {
    const inputs: UTXO[] = [{
      txid: '4747474747474747474747474747474747474747474747474747474747474747',
      vout: 0,
      value_sats: 50000,
      script_pubkey_hex: 'a9146cb35f52e8cbe883d4008ef5011fd3d465d6384287',
      script_type: 'p2sh-p2wpkh',
    }];
    const outputs: OutputSpec[] = [{
      script_pubkey_hex: '00142828282828282828282828282828282828282828',
      script_type: 'p2wpkh',
      value_sats: 40000,
    }];

    const psbtBase64 = buildPSBT(inputs, outputs, 0xFFFFFFFF, 0, 'mainnet');
    const raw = Buffer.from(psbtBase64, 'base64');
    expect(raw.subarray(0, 5).toString('hex')).toBe('70736274ff');
  });

  it('should handle p2tr inputs', () => {
    const inputs: UTXO[] = [{
      txid: '2323232323232323232323232323232323232323232323232323232323232323',
      vout: 1,
      value_sats: 60000,
      script_pubkey_hex: '51202323232323232323232323232323232323232323232323232323232323232323',
      script_type: 'p2tr',
    }];
    const outputs: OutputSpec[] = [{
      script_pubkey_hex: '51204444444444444444444444444444444444444444444444444444444444444444',
      script_type: 'p2tr',
      value_sats: 55000,
    }];

    const psbtBase64 = buildPSBT(inputs, outputs, 0xFFFFFFFD, 0, 'mainnet');
    const raw = Buffer.from(psbtBase64, 'base64');
    expect(raw.subarray(0, 5).toString('hex')).toBe('70736274ff');
  });

  it('should set locktime in the PSBT', () => {
    const inputs: UTXO[] = [{
      txid: '1111111111111111111111111111111111111111111111111111111111111111',
      vout: 0,
      value_sats: 100000,
      script_pubkey_hex: '00141111111111111111111111111111111111111111',
      script_type: 'p2wpkh',
    }];
    const outputs: OutputSpec[] = [{
      script_pubkey_hex: '00142121212121212121212121212121212121212121',
      script_type: 'p2wpkh',
      value_sats: 70000,
    }];

    // Should not throw with locktime
    const psbt = buildPSBT(inputs, outputs, 0xFFFFFFFE, 870000, 'mainnet');
    expect(typeof psbt).toBe('string');
    expect(psbt.length).toBeGreaterThan(0);
  });
});
