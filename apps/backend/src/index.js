/**
 * Lotus Core simulator server — Node.js, no dependencies, no keys.
 * Run: pnpm dev:backend  (http://localhost:8080)
 */
'use strict';

const http = require('http');
const { freshState, transfer, claimRewards, decideApproval, evolve, concierge } = require('./lotus');

const PORT = Number(process.env.PORT || 8080);
const state = freshState();

function send(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, service: 'lotus-backend', mode: 'simulator' });
    if (req.method === 'GET' && url.pathname === '/lotus') return send(res, 200, { ok: true, lotus: state, message: 'Lotus, rebuilt by the hive mind. Simulator only.' });
    if (req.method === 'GET' && url.pathname === '/lotus/concierge') return send(res, 200, { ok: true, answer: concierge(state) });
    if (req.method === 'GET' && url.pathname === '/lotus/seeds') return send(res, 200, { ok: true, promptSeeds: state.promptSeeds });
    if (req.method === 'POST' && url.pathname === '/lotus/transfer') {
      const body = await readBody(req);
      const result = transfer(state, body);
      return send(res, 200, { ok: true, ...result });
    }
    if (req.method === 'POST' && url.pathname === '/lotus/claim') {
      const body = await readBody(req);
      const result = claimRewards(state, body.points);
      return send(res, 200, { ok: true, ...result });
    }
    if (req.method === 'POST' && url.pathname === '/lotus/approve') {
      const body = await readBody(req);
      const approval = decideApproval(state, body.id, body.decision);
      return send(res, 200, { ok: true, approval, balancePetal: state.balancePetal, rewardsRatePercent: state.rewardsRatePercent, card: state.card });
    }
    if (req.method === 'POST' && url.pathname === '/lotus/evolve') {
      const result = evolve(state);
      return send(res, 200, { ok: true, ...result });
    }
    return send(res, 404, { ok: false, error: 'Not found. Try GET /lotus or GET /health.' });
  } catch (e) {
    return send(res, 400, { ok: false, error: e.message });
  }
});

server.listen(PORT, () => {
  console.log(`Lotus Core simulator on http://localhost:${PORT} — GET /lotus`);
  console.log(`Balance: ${state.balancePetal} PETAL, ${state.rewardsPoints} Rewards, generation ${state.generation}. Simulator only.`);
});
