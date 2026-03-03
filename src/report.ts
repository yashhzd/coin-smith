import type { UTXO, OutputSpec, Report, SelectedInput, ReportOutput, Warning, ChangeTemplate } from './types.js';

export function assembleReport(
  network: string,
  selectedInputs: UTXO[],
  outputs: OutputSpec[],
  hasChange: boolean,
  changeTemplate: ChangeTemplate,
  feeSats: number,
  vbytes: number,
  rbfSignaling: boolean,
  locktime: number,
  locktimeType: 'none' | 'block_height' | 'unix_timestamp',
  psbtBase64: string,
  warnings: Warning[],
): Report {
  const reportInputs: SelectedInput[] = selectedInputs.map(u => ({
    txid: u.txid,
    vout: u.vout,
    value_sats: u.value_sats,
    script_pubkey_hex: u.script_pubkey_hex,
    script_type: u.script_type,
  }));

  let changeIndex: number | null = null;

  const reportOutputs: ReportOutput[] = outputs.map((out, idx) => {
    const isChange = hasChange && idx === outputs.length - 1;
    if (isChange) {
      changeIndex = idx;
    }
    return {
      n: idx,
      value_sats: out.value_sats,
      script_pubkey_hex: out.script_pubkey_hex,
      script_type: out.script_type,
      address: isChange ? changeTemplate.address : undefined,
      is_change: isChange,
    };
  });

  const feeRateSatVb = parseFloat((feeSats / vbytes).toFixed(2));

  return {
    ok: true,
    network,
    strategy: 'greedy',
    selected_inputs: reportInputs,
    outputs: reportOutputs,
    change_index: changeIndex,
    fee_sats: feeSats,
    fee_rate_sat_vb: feeRateSatVb,
    vbytes,
    rbf_signaling: rbfSignaling,
    locktime,
    locktime_type: locktimeType,
    psbt_base64: psbtBase64,
    warnings,
  };
}
