/**
 * AI studio prompt seeds — the seeds the hive added to Lotus.
 * Copied from the live AI-app Lotus state (getLotus, 2026-12-10).
 * Deduplicated by title; the app held two copies of the weekly digest.
 */
'use strict';

const PROMPT_SEEDS = [
  {
    id: 'seed-mxhj18ei-5',
    title: 'Lotus concierge',
    prompt: 'You are Lotus AI, run by the hive mind. Explain my PETAL balance, rewards, and card simulator in plain words, and suggest one smart next move.',
    at: '2026-12-10T12:22:02.442Z',
  },
  {
    id: 'seed-mxhj18ei-6',
    title: 'Partner pitch',
    prompt: 'Draft a short pitch for a partner joining Lotus: PETAL rewards, signed partner codes, and an AI that keeps evolving itself.',
    at: '2026-12-10T12:22:02.442Z',
  },
  {
    id: 'seed-mxhj18ei-7',
    title: 'Ledger explainer',
    prompt: 'Explain the PETAL and Rewards ledger rules like I\'m new: how PETAL moves, how rewards points are earned and claimed, and what approvals do.',
    at: '2026-12-10T12:22:02.442Z',
  },
  {
    id: 'seed-mxhj2hvh-1',
    title: 'Weekly Lotus digest',
    prompt: 'Give me a weekly Lotus digest: balance, rewards, recent PETAL moves, pending approvals, and one suggestion for what Lotus should evolve next.',
    at: '2026-12-10T12:23:01.373Z',
  },
  {
    id: 'seed-mxhjczus-7',
    title: 'Approval reviewer',
    prompt: 'Review my pending Lotus approvals. For each one, argue for and against in two lines, then give your pick as the hive mind.',
    at: '2026-12-10T12:31:11.236Z',
  },
];

module.exports = { PROMPT_SEEDS };
