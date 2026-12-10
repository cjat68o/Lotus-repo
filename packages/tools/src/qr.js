/**
 * Partner QR payloads — encoding only, no QR image library needed.
 * A partner code is a base64 JSON payload (see partner-signer.js).
 * Any QR generator can render the `qrPayload` string; the wallet app
 * decodes it with decodeQrPayload() and verifies the signature.
 */
'use strict';

function encodeQrPayload(code) {
  return Buffer.from(JSON.stringify(code), 'utf8').toString('base64');
}

function decodeQrPayload(qrPayload) {
  const json = Buffer.from(qrPayload, 'base64').toString('utf8');
  const code = JSON.parse(json);
  if (code.kind !== 'lotus-partner-code') throw new Error('Not a Lotus partner code');
  return code;
}

module.exports = { encodeQrPayload, decodeQrPayload };
