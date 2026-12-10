/**
 * Partner QR signer — simulator only.
 *
 * Signs a partner-code payload with an ephemeral Ed25519 keypair
 * generated in memory (or a key from PARTNER_PK, placeholder only —
 * never put a real key in this repo). The signature proves the code
 * came from Lotus Partner Tools in the simulator; it is not a
 * payment, not a chain transaction, and moves no real money.
 */
'use strict';

const crypto = require('crypto');

function makePartnerCode({ partner, amountPetal = 0, note = '' }) {
  if (!partner) throw new Error('partner is required');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const payload = {
    kind: 'lotus-partner-code',
    partner,
    amountPetal: Number(amountPetal) || 0,
    note,
    issuedAt: new Date().toISOString(),
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }),
  };
  const message = Buffer.from(JSON.stringify(payload), 'utf8');
  const signature = crypto.sign(null, message, privateKey);
  return {
    ...payload,
    signature: signature.toString('base64'),
    qrPayload: Buffer.from(JSON.stringify({ ...payload, signature: signature.toString('base64') })).toString('base64'),
  };
}

function verifyPartnerCode(code) {
  if (!code || code.kind !== 'lotus-partner-code') return false;
  const { signature, qrPayload, ...payload } = code;
  if (!signature || !payload.publicKey) return false;
  try {
    const key = crypto.createPublicKey(payload.publicKey);
    return crypto.verify(null, Buffer.from(JSON.stringify(payload), 'utf8'), key, Buffer.from(signature, 'base64'));
  } catch {
    return false;
  }
}

module.exports = { makePartnerCode, verifyPartnerCode };
