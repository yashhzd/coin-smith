import type { Fixture, ScriptType } from './types.js';

const VALID_SCRIPT_TYPES: ScriptType[] = ['p2pkh', 'p2wpkh', 'p2sh-p2wpkh', 'p2tr', 'p2wsh'];
const HEX_RE = /^[0-9a-fA-F]+$/;

function isValidHex(s: string): boolean {
  return typeof s === 'string' && s.length > 0 && s.length % 2 === 0 && HEX_RE.test(s);
}

export function validateFixture(data: unknown): Fixture {
  if (typeof data !== 'object' || data === null) {
    throw new ValidationError('INVALID_FIXTURE', 'Fixture must be a JSON object');
  }

  const obj = data as Record<string, unknown>;

  if (typeof obj.network !== 'string' || obj.network.length === 0) {
    throw new ValidationError('INVALID_NETWORK', 'network must be a non-empty string');
  }

  if (!Array.isArray(obj.utxos) || obj.utxos.length === 0) {
    throw new ValidationError('INVALID_UTXOS', 'utxos must be a non-empty array');
  }

  for (let i = 0; i < obj.utxos.length; i++) {
    validateUTXO(obj.utxos[i], i);
  }

  if (!Array.isArray(obj.payments) || obj.payments.length === 0) {
    throw new ValidationError('INVALID_PAYMENTS', 'payments must be a non-empty array');
  }

  for (let i = 0; i < obj.payments.length; i++) {
    validatePayment(obj.payments[i], i);
  }

  if (typeof obj.change !== 'object' || obj.change === null) {
    throw new ValidationError('INVALID_CHANGE', 'change must be an object');
  }

  const change = obj.change as Record<string, unknown>;
  if (typeof change.script_pubkey_hex !== 'string' || !isValidHex(change.script_pubkey_hex)) {
    throw new ValidationError('INVALID_CHANGE', 'change.script_pubkey_hex must be valid hex');
  }
  if (typeof change.script_type !== 'string' || !VALID_SCRIPT_TYPES.includes(change.script_type as ScriptType)) {
    throw new ValidationError('INVALID_CHANGE', 'change.script_type must be a valid script type');
  }

  if (typeof obj.fee_rate_sat_vb !== 'number' || obj.fee_rate_sat_vb <= 0) {
    throw new ValidationError('INVALID_FEE_RATE', 'fee_rate_sat_vb must be a positive number');
  }

  if (obj.policy !== undefined) {
    if (typeof obj.policy !== 'object' || obj.policy === null) {
      throw new ValidationError('INVALID_POLICY', 'policy must be an object');
    }
    const policy = obj.policy as Record<string, unknown>;
    if (policy.max_inputs !== undefined) {
      if (typeof policy.max_inputs !== 'number' || policy.max_inputs <= 0) {
        throw new ValidationError('INVALID_POLICY', 'policy.max_inputs must be a positive number');
      }
    }
  }

  return data as Fixture;
}

function validateUTXO(utxo: unknown, index: number): void {
  if (typeof utxo !== 'object' || utxo === null) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}] must be an object`);
  }

  const u = utxo as Record<string, unknown>;

  if (typeof u.txid !== 'string' || !/^[0-9a-fA-F]{64}$/.test(u.txid)) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}].txid must be 64 hex characters`);
  }

  if (typeof u.vout !== 'number' || u.vout < 0 || !Number.isInteger(u.vout)) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}].vout must be a non-negative integer`);
  }

  if (typeof u.value_sats !== 'number' || u.value_sats <= 0 || !Number.isInteger(u.value_sats)) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}].value_sats must be a positive integer`);
  }

  if (typeof u.script_pubkey_hex !== 'string' || !isValidHex(u.script_pubkey_hex)) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}].script_pubkey_hex must be valid hex`);
  }

  if (typeof u.script_type !== 'string' || !VALID_SCRIPT_TYPES.includes(u.script_type as ScriptType)) {
    throw new ValidationError('INVALID_UTXO', `utxos[${index}].script_type must be a valid script type`);
  }
}

function validatePayment(payment: unknown, index: number): void {
  if (typeof payment !== 'object' || payment === null) {
    throw new ValidationError('INVALID_PAYMENT', `payments[${index}] must be an object`);
  }

  const p = payment as Record<string, unknown>;

  if (typeof p.value_sats !== 'number' || p.value_sats <= 0 || !Number.isInteger(p.value_sats)) {
    throw new ValidationError('INVALID_PAYMENT', `payments[${index}].value_sats must be a positive integer`);
  }

  if (typeof p.script_pubkey_hex !== 'string' || !isValidHex(p.script_pubkey_hex)) {
    throw new ValidationError('INVALID_PAYMENT', `payments[${index}].script_pubkey_hex must be valid hex`);
  }
}

export class ValidationError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'ValidationError';
  }
}
