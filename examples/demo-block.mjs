// demo-block.mjs — Sayay Guard live demo for Token FinOps talk
// Run from the sayay repo root:  node examples/demo-block.mjs
// Shows the circuit breaker: allow → warn → degrade → block
//
// Verified 2026-10-05 against dist/index.js (SayayGuard + MemoryStorage).

import { SayayGuard, MemoryStorage } from '../dist/index.js';

// Budget: $5/day. Thresholds are PERCENTAGES: warn at 80%, degrade at 95%.
const guard = new SayayGuard({
  storage: new MemoryStorage(),
  budget: { dailyUsd: 5.0, monthlyUsd: 50.0 },
  onExceeded: 'block',
  warnThreshold: 80,     // ⚠️  at 80% of daily budget
  degradeThreshold: 95,  // 🔻 at 95%, suggest a cheaper model
  degradeToModel: 'meta-llama/llama-3.3-70b-instruct:free',
});

const USER = 'carlos-demo';

// Pretty print one decision
function show(label, cost, decision, spent) {
  const icon = { allow: '✅', warn: '⚠️ ', degrade: '🔻', block: '⛔' }[decision.action];
  const pct = ((spent / 5.0) * 100).toFixed(0);
  let line = `${icon} check $${cost.toFixed(2).padStart(5)} → ${decision.action.toUpperCase().padEnd(7)} | gastado $${spent.toFixed(2)} / $5.00 (${pct}%)`;
  if (decision.suggestedModel) line += `\n     → degradeToModel: ${decision.suggestedModel}`;
  if (decision.reason) line += `\n     → ${decision.reason}`;
  console.log(line);
}

console.log('\n⚓ Sayay Guard — budget $5.00/día · onExceeded: block\n');

// A sequence of LLM calls that walks the budget up to the block.
// $5 budget — Sayay warns when a call won't fit, and BLOCKS once nothing remains:
// 2.0 (allow,40%) → 2.1 (allow,82%) → 0.9 (allow,100% → budget agotado) → 0.5 (BLOCK)
const calls = [2.0, 2.1, 0.9, 0.5];
let spent = 0;

for (const cost of calls) {
  const decision = await guard.check(USER, cost);
  if (decision.action !== 'block') {
    await guard.record(USER, cost); // only record if we actually spend
    spent += cost;
  }
  show('call', cost, decision, spent);
  if (decision.action === 'block') {
    console.log('\n   La llamada NO se ejecutó. El gasto se detuvo antes de quemar el presupuesto.');
    break;
  }
}

console.log('\n💡 Antes de CADA llamada, Sayay decide: allow · warn · degrade · block.');
console.log('   Zero deps · Apache 2.0 · npm i github:breakingthecloud/sayay\n');
