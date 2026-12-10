#!/usr/bin/env node
/**
 * Usage:
 *   node bin/sign-partner-code.js --partner "Cafe Demo" --amount 25 --note "Welcome offer"
 *   node bin/sign-partner-code.js --help
 * Simulator only — signs a partner code with an ephemeral key.
 */
'use strict';

const { makePartnerCode, verifyPartnerCode } = require('../src/partner-signer');

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1]]);
    return acc;
  }, []).filter(([, v]) => v !== undefined && !String(v).startsWith('--')),
);

if (args.help || !args.partner) {
  console.log('Usage: node bin/sign-partner-code.js --partner "Name" [--amount 25] [--note "…"]');
  process.exit(args.help ? 0 : 1);
}

const code = makePartnerCode({ partner: args.partner, amountPetal: args.amount, note: args.note || '' });
console.log(JSON.stringify(code, null, 2));
console.log('verify:', verifyPartnerCode(code));
console.log('Simulator only — no real money, no chain.');
