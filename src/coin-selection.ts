import type { UTXO, ChangeTemplate, OutputSpec, Policy } from './types.js';
import { estimateVbytes, calculateMinFee } from './fee-estimator.js';

export class InsufficientFundsError extends Error {
  code = 'INSUFFICIENT_FUNDS';
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientFundsError';
  }
}

export function selectCoins(
  utxos: UTXO[],
  payments: OutputSpec[],
  feeRate: number,
  changeTemplate: ChangeTemplate,
  policy?: Policy,
): UTXO[] {
  const totalPayments = payments.reduce((sum, p) => sum + p.value_sats, 0);

  // Sort UTXOs by value descending (greedy largest-first)
  let candidates = [...utxos].sort((a, b) => b.value_sats - a.value_sats);

  // Apply max_inputs policy to limit candidates
  if (policy?.max_inputs !== undefined) {
    candidates = candidates.slice(0, policy.max_inputs);
  }

  const selected: UTXO[] = [];

  for (const utxo of candidates) {
    selected.push(utxo);

    const inputSum = selected.reduce((sum, u) => sum + u.value_sats, 0);

    // Estimate fee with change output
    const outputsWithChange: OutputSpec[] = [
      ...payments,
      { script_pubkey_hex: changeTemplate.script_pubkey_hex, script_type: changeTemplate.script_type, value_sats: 0 },
    ];
    const vbytesWithChange = estimateVbytes(selected, outputsWithChange);
    const feeWithChange = calculateMinFee(vbytesWithChange, feeRate);

    if (inputSum >= totalPayments + feeWithChange + 546) {
      // Enough with change
      break;
    }

    // Also check if enough without change
    const vbytesNoChange = estimateVbytes(selected, payments);
    const feeNoChange = calculateMinFee(vbytesNoChange, feeRate);

    if (inputSum >= totalPayments + feeNoChange) {
      // Enough for a no-change transaction
      break;
    }
  }

  const selectedSum = selected.reduce((sum, u) => sum + u.value_sats, 0);
  const vbytesNoChange = estimateVbytes(selected, payments);
  const feeNoChange = calculateMinFee(vbytesNoChange, feeRate);

  if (selectedSum < totalPayments + feeNoChange) {
    throw new InsufficientFundsError(
      `Insufficient funds: have ${selectedSum} sats, need ${totalPayments + feeNoChange} sats (payments + min fee)`
    );
  }

  // Optimization: try removing the smallest selected input
  if (selected.length > 1) {
    const withoutSmallest = selected
      .slice()
      .sort((a, b) => a.value_sats - b.value_sats);
    const smallest = withoutSmallest[0];
    const reduced = selected.filter(u => u !== smallest);
    const reducedSum = reduced.reduce((sum, u) => sum + u.value_sats, 0);

    const reducedVbytesNoChange = estimateVbytes(reduced, payments);
    const reducedFeeNoChange = calculateMinFee(reducedVbytesNoChange, feeRate);

    if (reducedSum >= totalPayments + reducedFeeNoChange) {
      // Check if we can also cover with change
      const outputsWithChange: OutputSpec[] = [
        ...payments,
        { script_pubkey_hex: changeTemplate.script_pubkey_hex, script_type: changeTemplate.script_type, value_sats: 0 },
      ];
      const reducedVbytesWithChange = estimateVbytes(reduced, outputsWithChange);
      const reducedFeeWithChange = calculateMinFee(reducedVbytesWithChange, feeRate);
      const reducedLeftover = reducedSum - totalPayments - reducedFeeWithChange;

      if (reducedLeftover >= 546 || reducedSum >= totalPayments + reducedFeeNoChange) {
        return reduced;
      }
    }
  }

  return selected;
}
