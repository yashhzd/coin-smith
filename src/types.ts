export type ScriptType = 'p2pkh' | 'p2wpkh' | 'p2sh-p2wpkh' | 'p2tr' | 'p2wsh';

export interface UTXO {
  txid: string;
  vout: number;
  value_sats: number;
  script_pubkey_hex: string;
  script_type: ScriptType;
  address?: string;
}

export interface Payment {
  address?: string;
  script_pubkey_hex: string;
  script_type: ScriptType;
  value_sats: number;
}

export interface ChangeTemplate {
  address?: string;
  script_pubkey_hex: string;
  script_type: ScriptType;
}

export interface Policy {
  max_inputs?: number;
}

export interface Fixture {
  network: string;
  utxos: UTXO[];
  payments: Payment[];
  change: ChangeTemplate;
  fee_rate_sat_vb: number;
  rbf?: boolean;
  locktime?: number;
  current_height?: number;
  policy?: Policy;
}

export interface SelectedInput {
  txid: string;
  vout: number;
  value_sats: number;
  script_pubkey_hex: string;
  script_type: ScriptType;
}

export interface ReportOutput {
  n: number;
  value_sats: number;
  script_pubkey_hex: string;
  script_type: ScriptType;
  address?: string;
  is_change: boolean;
}

export interface Warning {
  code: string;
  message: string;
}

export interface Report {
  ok: true;
  network: string;
  strategy: string;
  selected_inputs: SelectedInput[];
  outputs: ReportOutput[];
  change_index: number | null;
  fee_sats: number;
  fee_rate_sat_vb: number;
  vbytes: number;
  rbf_signaling: boolean;
  locktime: number;
  locktime_type: 'none' | 'block_height' | 'unix_timestamp';
  psbt_base64: string;
  warnings: Warning[];
}

export interface ErrorReport {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export type BuildResult = Report | ErrorReport;

export interface OutputSpec {
  script_pubkey_hex: string;
  script_type: ScriptType;
  value_sats: number;
}

export interface TxBuildResult {
  outputs: OutputSpec[];
  changeValue: number;
  fee: number;
  vbytes: number;
  hasChange: boolean;
}

export interface SequenceLocktime {
  nSequence: number;
  nLockTime: number;
  rbfSignaling: boolean;
  locktimeType: 'none' | 'block_height' | 'unix_timestamp';
}
