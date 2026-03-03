import express from 'express';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFixture, ValidationError } from './validator.js';
import { computeSequenceAndLocktime } from './rbf-locktime.js';
import { selectCoins, InsufficientFundsError } from './coin-selection.js';
import { buildTransaction } from './tx-builder.js';
import { buildPSBT } from './psbt-builder.js';
import { generateWarnings } from './warnings.js';
import { assembleReport } from './report.js';
import type { OutputSpec, ErrorReport } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT ?? '3000', 10);

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '..', 'web')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/build', (req, res) => {
  try {
    const fixture = validateFixture(req.body);
    const { nSequence, nLockTime, rbfSignaling, locktimeType } = computeSequenceAndLocktime(fixture);

    const paymentOutputs: OutputSpec[] = fixture.payments.map(p => ({
      script_pubkey_hex: p.script_pubkey_hex,
      script_type: p.script_type,
      value_sats: p.value_sats,
    }));

    const selectedInputs = selectCoins(
      fixture.utxos,
      paymentOutputs,
      fixture.fee_rate_sat_vb,
      fixture.change,
      fixture.policy,
    );

    const txResult = buildTransaction(
      selectedInputs,
      paymentOutputs,
      fixture.change,
      fixture.fee_rate_sat_vb,
    );

    const psbtBase64 = buildPSBT(
      selectedInputs,
      txResult.outputs,
      nSequence,
      nLockTime,
      fixture.network,
    );

    const feeRateSatVb = txResult.fee / txResult.vbytes;
    const warnings = generateWarnings(txResult.fee, feeRateSatVb, txResult.hasChange, rbfSignaling);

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

    res.json(report);
  } catch (err: unknown) {
    if (err instanceof ValidationError) {
      const errReport: ErrorReport = { ok: false, error: { code: err.code, message: err.message } };
      res.status(400).json(errReport);
      return;
    }
    if (err instanceof InsufficientFundsError) {
      const errReport: ErrorReport = { ok: false, error: { code: err.code, message: err.message } };
      res.status(400).json(errReport);
      return;
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    const errReport: ErrorReport = { ok: false, error: { code: 'INTERNAL_ERROR', message } };
    res.status(500).json(errReport);
  }
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'web', 'index.html'));
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${PORT}`);
});
