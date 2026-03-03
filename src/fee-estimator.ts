import type { ScriptType, UTXO, OutputSpec } from './types.js';

// Input weights in weight units (WU)
const INPUT_WEIGHT: Record<ScriptType, number> = {
  'p2pkh':       592,   // 148 * 4
  'p2sh-p2wpkh': 364,   // 64 * 4 + 108
  'p2wpkh':      272,   // 41 * 4 + 108
  'p2tr':        230,   // 41 * 4 + 66
  'p2wsh':       272,   // 41 * 4 + 108
};

// Output weights in weight units (WU)
const OUTPUT_WEIGHT: Record<string, number> = {
  'p2pkh':       136,   // 34 * 4
  'p2wpkh':      124,   // 31 * 4
  'p2sh':        128,   // 32 * 4
  'p2sh-p2wpkh': 128,   // 32 * 4
  'p2tr':        172,   // 43 * 4
  'p2wsh':       172,   // 43 * 4
};

const SEGWIT_TYPES: ScriptType[] = ['p2wpkh', 'p2sh-p2wpkh', 'p2tr', 'p2wsh'];

function varintSize(count: number): number {
  if (count < 253) return 1;
  if (count <= 65535) return 3;
  return 5;
}

export function getInputWeight(scriptType: ScriptType): number {
  return INPUT_WEIGHT[scriptType];
}

export function getOutputWeight(scriptType: string): number {
  return OUTPUT_WEIGHT[scriptType] ?? 136; // default to p2pkh size
}

export function estimateWeight(inputs: UTXO[], outputs: OutputSpec[]): number {
  const hasWitness = inputs.some(i => SEGWIT_TYPES.includes(i.script_type));

  // Transaction overhead (non-witness): version(4) + vin_count(varint) + vout_count(varint) + locktime(4)
  const overheadNonWitness = 4 + varintSize(inputs.length) + varintSize(outputs.length) + 4;
  let overheadWeight = overheadNonWitness * 4;

  // Witness overhead: marker(1) + flag(1) = 2 bytes (witness weight, counted at 1x)
  if (hasWitness) {
    overheadWeight += 2;
  }

  // Input weights
  let inputWeight = 0;
  for (const input of inputs) {
    inputWeight += getInputWeight(input.script_type);
  }

  // Output weights
  let outputWeight = 0;
  for (const output of outputs) {
    outputWeight += getOutputWeight(output.script_type);
  }

  return overheadWeight + inputWeight + outputWeight;
}

export function weightToVbytes(weight: number): number {
  return Math.ceil(weight / 4);
}

export function estimateVbytes(inputs: UTXO[], outputs: OutputSpec[]): number {
  return weightToVbytes(estimateWeight(inputs, outputs));
}

export function calculateMinFee(vbytes: number, feeRate: number): number {
  return Math.ceil(vbytes * feeRate);
}
