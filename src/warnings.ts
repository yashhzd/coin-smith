import type { Warning } from './types.js';

export function generateWarnings(
  feeSats: number,
  feeRateSatVb: number,
  hasChange: boolean,
  rbfSignaling: boolean,
): Warning[] {
  const warnings: Warning[] = [];

  if (feeSats > 1_000_000 || feeRateSatVb > 200) {
    warnings.push({ code: 'HIGH_FEE', message: 'Transaction fee is unusually high' });
  }

  if (!hasChange) {
    warnings.push({ code: 'SEND_ALL', message: 'No change output; entire balance minus fee is sent' });
  }

  if (rbfSignaling) {
    warnings.push({ code: 'RBF_SIGNALING', message: 'Transaction signals Replace-By-Fee (RBF)' });
  }

  return warnings;
}
