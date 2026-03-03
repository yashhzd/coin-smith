import * as fs from 'node:fs';
import * as path from 'node:path';
import { validateFixture, ValidationError } from './validator.js';
import { computeSequenceAndLocktime } from './rbf-locktime.js';
import { selectCoins, InsufficientFundsError } from './coin-selection.js';
import { buildTransaction } from './tx-builder.js';
import { buildPSBT } from './psbt-builder.js';
import { generateWarnings } from './warnings.js';
import { assembleReport } from './report.js';
import type { ErrorReport, OutputSpec } from './types.js';

function writeError(outputFile: string, code: string, message: string): void {
  const report: ErrorReport = {
    ok: false,
    error: { code, message },
  };
  fs.writeFileSync(outputFile, JSON.stringify(report, null, 2));
}

function main(): void {
  const fixturePath = process.argv[2];
  const outputFile = process.argv[3];

  if (!fixturePath || !outputFile) {
    console.error('Usage: cli.ts <fixture.json> <output.json>');
    process.exit(1);
  }

  try {
    // 1. Read fixture
    const raw = fs.readFileSync(fixturePath, 'utf-8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      writeError(outputFile, 'INVALID_JSON', 'Failed to parse fixture JSON');
      process.exit(1);
    }

    // 2. Validate fixture
    const fixture = validateFixture(parsed);

    // 3. Compute RBF / locktime
    const { nSequence, nLockTime, rbfSignaling, locktimeType } = computeSequenceAndLocktime(fixture);

    // 4. Convert payments to OutputSpec
    const paymentOutputs: OutputSpec[] = fixture.payments.map(p => ({
      script_pubkey_hex: p.script_pubkey_hex,
      script_type: p.script_type,
      value_sats: p.value_sats,
    }));

    // 5. Select coins
    const selectedInputs = selectCoins(
      fixture.utxos,
      paymentOutputs,
      fixture.fee_rate_sat_vb,
      fixture.change,
      fixture.policy,
    );

    // 6. Build transaction (fee/change loop)
    const txResult = buildTransaction(
      selectedInputs,
      paymentOutputs,
      fixture.change,
      fixture.fee_rate_sat_vb,
    );

    // 7. Build PSBT
    const psbtBase64 = buildPSBT(
      selectedInputs,
      txResult.outputs,
      nSequence,
      nLockTime,
      fixture.network,
    );

    // 8. Compute fee rate for report
    const feeRateSatVb = txResult.fee / txResult.vbytes;

    // 9. Generate warnings
    const warnings = generateWarnings(
      txResult.fee,
      feeRateSatVb,
      txResult.hasChange,
      rbfSignaling,
    );

    // 10. Assemble report
    const report = assembleReport(
      fixture.network,
      selectedInputs,
      txResult.outputs,
      txResult.hasChange,
      fixture.change,
      txResult.fee,
      txResult.vbytes,
      rbfSignaling,
      nLockTime,
      locktimeType,
      psbtBase64,
      warnings,
    );

    // 11. Write output
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, JSON.stringify(report, null, 2));
    process.exit(0);
  } catch (err: unknown) {
    if (err instanceof ValidationError) {
      writeError(outputFile, err.code, err.message);
      process.exit(1);
    }
    if (err instanceof InsufficientFundsError) {
      writeError(outputFile, err.code, err.message);
      process.exit(1);
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    writeError(outputFile, 'INTERNAL_ERROR', message);
    process.exit(1);
  }
}

main();
