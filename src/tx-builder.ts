import type { UTXO, OutputSpec, ChangeTemplate, TxBuildResult } from './types.js';
import { estimateVbytes, calculateMinFee } from './fee-estimator.js';

const DUST_THRESHOLD = 546;

export function buildTransaction(
  selectedInputs: UTXO[],
  payments: OutputSpec[],
  changeTemplate: ChangeTemplate,
  feeRate: number,
): TxBuildResult {
  const inputSum = selectedInputs.reduce((sum, u) => sum + u.value_sats, 0);
  const paymentSum = payments.reduce((sum, p) => sum + p.value_sats, 0);

  // Try WITH change output
  const changeOutput: OutputSpec = {
    script_pubkey_hex: changeTemplate.script_pubkey_hex,
    script_type: changeTemplate.script_type,
    value_sats: 0, // placeholder
  };
  const allOutputsWithChange = [...payments, changeOutput];

  const vbytesWithChange = estimateVbytes(selectedInputs, allOutputsWithChange);
  const feeWithChange = calculateMinFee(vbytesWithChange, feeRate);
  const changeValue = inputSum - paymentSum - feeWithChange;

  if (changeValue >= DUST_THRESHOLD) {
    // Change output is viable
    changeOutput.value_sats = changeValue;
    return {
      outputs: allOutputsWithChange,
      changeValue,
      fee: feeWithChange,
      vbytes: vbytesWithChange,
      hasChange: true,
    };
  }

  // Try WITHOUT change output (send-all / dust change scenario)
  const vbytesWithout = estimateVbytes(selectedInputs, payments);
  const feeWithout = calculateMinFee(vbytesWithout, feeRate);
  const leftover = inputSum - paymentSum;

  if (leftover < feeWithout) {
    // Defensive check — shouldn't happen if coin selection was correct
    throw new Error(
      `Insufficient funds after coin selection: leftover ${leftover} < min fee ${feeWithout}`
    );
  }

  // No change — entire leftover becomes fee
  return {
    outputs: [...payments],
    changeValue: 0,
    fee: leftover,
    vbytes: vbytesWithout,
    hasChange: false,
  };
}
