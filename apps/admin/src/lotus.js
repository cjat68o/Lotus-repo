/** Lotus API client for the admin dashboard (simulator backend). */
export async function fetchLotus() {
  const res = await fetch('/lotus');
  if (!res.ok) throw new Error(`Lotus backend error: ${res.status}`);
  const body = await res.json();
  return body.lotus;
}

export async function decideApproval(id, decision) {
  const res = await fetch('/lotus/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, decision }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Approval failed');
  return body;
}

export async function evolveLotus() {
  const res = await fetch('/lotus/evolve', { method: 'POST' });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Evolve failed');
  return body;
}
