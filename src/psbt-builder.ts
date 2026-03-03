import { Psbt, networks } from 'bitcoinjs-lib';
import type { UTXO, OutputSpec } from './types.js';

function hexToUint8Array(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

function reverseBytes(bytes: Uint8Array): Uint8Array {
  const reversed = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    reversed[i] = bytes[bytes.length - 1 - i];
  }
  return reversed;
}

export function buildPSBT(
  selectedInputs: UTXO[],
  outputs: OutputSpec[],
  nSequence: number,
  nLockTime: number,
  network: string,
): string {
  const net = network === 'testnet' ? networks.testnet : networks.bitcoin;

  const psbt = new Psbt({ network: net });
  psbt.setVersion(2);
  psbt.setLocktime(nLockTime);

  for (const input of selectedInputs) {
    const txidBytes = reverseBytes(hexToUint8Array(input.txid));
    const scriptPubkey = hexToUint8Array(input.script_pubkey_hex);

    if (input.script_type === 'p2sh-p2wpkh') {
      // For p2sh-p2wpkh: witnessUtxo + redeemScript
      // p2sh scriptPubkey: a914{20-byte-hash}87
      // The hash inside is hash160 of the redeemScript, but we can't reverse it
      // We store witnessUtxo with the actual p2sh scriptPubkey
      // redeemScript = 0014{20-byte-pubkey-hash}
      // We extract the script hash from p2sh (bytes 2..22) and build a placeholder redeemScript
      const hashBytes = scriptPubkey.slice(2, 22);
      const redeemScript = new Uint8Array(22);
      redeemScript[0] = 0x00;
      redeemScript[1] = 0x14;
      redeemScript.set(hashBytes, 2);

      psbt.addInput({
        hash: txidBytes,
        index: input.vout,
        sequence: nSequence,
        witnessUtxo: {
          script: scriptPubkey,
          value: BigInt(input.value_sats),
        },
        redeemScript: redeemScript,
      });
    } else {
      // p2pkh, p2wpkh, p2tr, p2wsh: use witnessUtxo
      psbt.addInput({
        hash: txidBytes,
        index: input.vout,
        sequence: nSequence,
        witnessUtxo: {
          script: scriptPubkey,
          value: BigInt(input.value_sats),
        },
      });
    }
  }

  for (const output of outputs) {
    psbt.addOutput({
      script: hexToUint8Array(output.script_pubkey_hex),
      value: BigInt(output.value_sats),
    });
  }

  return psbt.toBase64();
}
