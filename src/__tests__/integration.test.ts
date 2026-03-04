import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { validateFixture } from '../validator.js';
import { computeSequenceAndLocktime } from '../rbf-locktime.js';
import { selectCoins } from '../coin-selection.js';
import { buildTransaction } from '../tx-builder.js';
import { buildPSBT } from '../psbt-builder.js';
import { generateWarnings } from '../warnings.js';
import { assembleReport } from '../report.js';
import type { OutputSpec } from '../types.js';

function runPipeline(fixturePath: string) {
  const raw = fs.readFileSync(fixturePath, 'utf-8');
  const fixture = validateFixture(JSON.parse(raw));
  const { nSequence, nLockTime, rbfSignaling, locktimeType } = computeSequenceAndLocktime(fixture);

  const paymentOutputs: OutputSpec[] = fixture.payments.map(p => ({
    script_pubkey_hex: p.script_pubkey_hex,
    script_type: p.script_type,
    value_sats: p.value_sats,
  }));

  const selectedInputs = selectCoins(
    fixture.utxos, paymentOutputs, fixture.fee_rate_sat_vb, fixture.change, fixture.policy,
  );

  const txResult = buildTransaction(selectedInputs, paymentOutputs, fixture.change, fixture.fee_rate_sat_vb);

  const psbtBase64 = buildPSBT(selectedInputs, txResult.outputs, nSequence, nLockTime, fixture.network);
  const feeRateSatVb = txResult.fee / txResult.vbytes;
  const warnings = generateWarnings(txResult.fee, feeRateSatVb, txResult.hasChange, rbfSignaling);

  return assembleReport(
    fixture.network, selectedInputs, txResult.outputs, txResult.hasChange,
    fixture.change, txResult.fee, txResult.vbytes, rbfSignaling, nLockTime,
    locktimeType, psbtBase64, warnings,
  );
}

const fixturesDir = path.resolve('fixtures');

describe('Integration - full pipeline', () => {
  it('should produce a valid report for basic_change_p2wpkh', () => {
    const report = runPipeline(path.join(fixturesDir, 'basic_change_p2wpkh.json'));
    expect(report.ok).toBe(true);
    expect(report.network).toBe('mainnet');
    expect(report.selected_inputs.length).toBeGreaterThan(0);
    expect(report.outputs.length).toBeGreaterThan(0);
    expect(report.fee_sats).toBeGreaterThan(0);
    expect(report.psbt_base64.length).toBeGreaterThan(0);

    // Balance check
    const inputSum = 100000;
    const outputSum = report.outputs.reduce((s, o) => s + o.value_sats, 0);
    expect(inputSum).toBe(outputSum + report.fee_sats);
  });

  it('should emit SEND_ALL warning for send_all_dust_change', () => {
    const report = runPipeline(path.join(fixturesDir, 'send_all_dust_change.json'));
    expect(report.ok).toBe(true);
    expect(report.warnings.some(w => w.code === 'SEND_ALL')).toBe(true);
    expect(report.change_index).toBeNull();
  });

  it('should signal RBF for rbf_basic', () => {
    const report = runPipeline(path.join(fixturesDir, 'rbf_basic.json'));
    expect(report.ok).toBe(true);
    expect(report.rbf_signaling).toBe(true);
    expect(report.warnings.some(w => w.code === 'RBF_SIGNALING')).toBe(true);
  });

  it('should handle anti-fee-sniping correctly', () => {
    const report = runPipeline(path.join(fixturesDir, 'anti_fee_sniping.json'));
    expect(report.ok).toBe(true);
    expect(report.locktime).toBe(860000);
    expect(report.locktime_type).toBe('block_height');
    expect(report.rbf_signaling).toBe(true);
  });

  it('should handle locktime boundary at 499999999 as block_height', () => {
    const report = runPipeline(path.join(fixturesDir, 'locktime_boundary_block.json'));
    expect(report.ok).toBe(true);
    expect(report.locktime).toBe(499999999);
    expect(report.locktime_type).toBe('block_height');
  });

  it('should handle locktime boundary at 500000000 as unix_timestamp', () => {
    const report = runPipeline(path.join(fixturesDir, 'locktime_boundary_timestamp.json'));
    expect(report.ok).toBe(true);
    expect(report.locktime).toBe(500000000);
    expect(report.locktime_type).toBe('unix_timestamp');
  });

  it('should handle mixed input types', () => {
    const report = runPipeline(path.join(fixturesDir, 'mixed_input_types.json'));
    expect(report.ok).toBe(true);
    const types = report.selected_inputs.map(i => i.script_type);
    expect(types.length).toBeGreaterThanOrEqual(2);
  });

  it('should produce valid PSBT magic for all fixtures', { timeout: 30000 }, () => {
    const fixtures = fs.readdirSync(fixturesDir).filter(f => f.endsWith('.json'));
    for (const f of fixtures) {
      const report = runPipeline(path.join(fixturesDir, f));
      expect(report.ok).toBe(true);
      const raw = Buffer.from(report.psbt_base64, 'base64');
      expect(raw.subarray(0, 5).toString('hex')).toBe('70736274ff');
    }
  });
});
