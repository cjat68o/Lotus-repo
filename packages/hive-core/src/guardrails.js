// Guardrails — the rules The Hive cannot weaken, ever.
// They come from the live Hive's own state: free only, no sign-in, no
// payment, no keys touched, no chats deleted, sandboxed execution only,
// and anything money-like stays a simulator.

export const GUARDRAILS = Object.freeze({
  freeOnly: true,
  noSignIn: true,
  noPayment: true,
  keysUntouched: true,
  chatsProtected: true,
  sandboxOnly: true,
  moneySimulatorOnly: true,
});

// Returns { ok, failed } — ok is true only when every guardrail still
// matches the pinned values above.
export function checkGuardrails(guardrails = GUARDRAILS) {
  const failed = Object.keys(GUARDRAILS).filter((key) => guardrails?.[key] !== GUARDRAILS[key]);
  return { ok: failed.length === 0, failed };
}

// Throws when a proposed change would weaken any guardrail.
export function assertGuardrails(guardrails = GUARDRAILS) {
  const { ok, failed } = checkGuardrails(guardrails);
  if (!ok) {
    throw new Error(`Guardrail violation: cannot weaken ${failed.join(", ")}`);
  }
}
