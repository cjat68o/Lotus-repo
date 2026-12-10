import { useEffect, useState } from 'react';
import { fetchLotus, decideApproval, evolveLotus } from './lotus.js';
import Approvals from './components/Approvals.jsx';
import Seeds from './components/Seeds.jsx';

/**
 * Lotus admin dashboard — approvals + AI studio.
 * Simulator only: PETAL / Rewards are simulator values, approvals
 * only move the simulator ledger. Start the backend first
 * (pnpm dev:backend) — the Vite proxy forwards /lotus to it.
 */
export default function App() {
  const [lotus, setLotus] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const refresh = async () => {
    try {
      setLotus(await fetchLotus());
      setError('');
    } catch (e) {
      setError('Backend not running — start it with pnpm dev:backend.');
    }
  };

  useEffect(() => { refresh(); }, []);

  const onDecide = async (id, decision) => {
    try {
      await decideApproval(id, decision);
      setNote(`Approval ${decision}.`);
      await refresh();
    } catch (e) {
      setNote(e.message);
    }
  };

  const onEvolve = async () => {
    try {
      const r = await evolveLotus();
      setNote(`Lotus evolved to generation ${r.generation}. +10 PETAL drip.`);
      await refresh();
    } catch (e) {
      setNote(e.message);
    }
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '0 auto', padding: 24 }}>
      <h1>Lotus Admin · simulator</h1>
      <p>Approvals + AI studio, tended by the hive. Simulator only — no real money.</p>
      {error && <p>{error}</p>}
      {lotus && (
        <>
          <p>
            <strong>{lotus.balancePetal} PETAL</strong> · {lotus.rewardsPoints} Rewards points ·{' '}
            {lotus.rewardsRatePercent}% rate · card limit {lotus.card.limitPetal} PETAL · generation {lotus.generation}
          </p>
          <button onClick={onEvolve}>Evolve Lotus now</button>
          {note && <p>{note}</p>}
          <Approvals approvals={lotus.approvals} onDecide={onDecide} />
          <Seeds seeds={lotus.promptSeeds} />
          <h2>Evolution log</h2>
          <ul>
            {lotus.evolution.map((e) => (
              <li key={e.id}><strong>{e.title}</strong> — {e.detail}</li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
