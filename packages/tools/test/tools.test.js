/**
 * Partner Tools tests. Run: pnpm --filter lotus-tools test
 * (or: node packages/tools/test/tools.test.js)
 */
'use strict';

const assert = require('node:assert');
const { makePartnerCode, verifyPartnerCode } = require('../src/partner-signer');
const { encodeQrPayload, decodeQrPayload } = require('../src/qr');
const { PROMPT_SEEDS } = require('../src/prompt-seeds');

const code = makePartnerCode({ partner: 'Cafe Demo', amountPetal: 25, note: 'Welcome offer' });
assert.strictEqual(code.kind, 'lotus-partner-code');
assert.strictEqual(code.partner, 'Cafe Demo');
assert.strictEqual(code.amountPetal, 25);
assert.ok(code.signature);
assert.ok(code.qrPayload);
assert.strictEqual(verifyPartnerCode(code), true, 'freshly signed code verifies');

const tampered = { ...code, amountPetal: 9999 };
assert.strictEqual(verifyPartnerCode(tampered), false, 'tampered code must not verify');
assert.strictEqual(verifyPartnerCode({ kind: 'lotus-partner-code' }), false, 'unsigned code must not verify');

const roundTripped = decodeQrPayload(encodeQrPayload(code));
assert.strictEqual(roundTripped.partner, 'Cafe Demo');
assert.strictEqual(verifyPartnerCode(roundTripped), true);

assert.strictEqual(PROMPT_SEEDS.length, 5);
assert.deepStrictEqual(
  PROMPT_SEEDS.map((s) => s.title),
  ['Lotus concierge', 'Partner pitch', 'Ledger explainer', 'Weekly Lotus digest', 'Approval reviewer'],
);

console.log('lotus-tools: all Partner Tools tests passed (simulator only).');
