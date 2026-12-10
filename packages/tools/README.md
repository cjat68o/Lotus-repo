# Lotus Partner Tools

Partner QR signer + prompt seeds, run by the hive in the AI app.
Simulator only.

## Sign a partner code

```sh
pnpm --filter lotus-tools run sign -- --partner "Cafe Demo" --amount 25
# or: node packages/tools/bin/sign-partner-code.js --partner "Cafe Demo" --amount 25
```

This generates an ephemeral Ed25519 keypair in memory, signs the
payload, and prints the code plus its base64 `qrPayload` (render that
string as a QR code in the wallet app). Verification is in
`src/partner-signer.js` (`verifyPartnerCode`).

Never put a real signing key in this repo. `PARTNER_PK` in
`.env.example` is a placeholder only.

## Prompt seeds

`src/prompt-seeds.js` holds the AI studio's five prompt seeds from the
live Lotus state: Lotus concierge, Partner pitch, Ledger explainer,
Weekly Lotus digest, and Approval reviewer. The backend serves them at
`GET /lotus/seeds`.
