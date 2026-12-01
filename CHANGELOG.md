# Sayay Changelog

> Historial público de releases de [`@carloscortezcloud/sayay-guard`](https://www.npmjs.com/package/@carloscortezcloud/sayay-guard) (npm) y `sayay` (PyPI) — 1 entrada por versión.
> Repo: https://github.com/breakingthecloud/sayay · Python: `sayay` · Ejemplos: `examples/` + `python/examples/`

Última actualización: **2026-09-13** · `v0.1.0` → `v0.5.0` (+ `v0.1.0-py`) · Verificado `git tag`.

---

## Overview

| Versión | Git tag | Fecha (git) | Fecha (registry) | Registry | Resumen |
|---------|---------|-------------|------------------|----------|---------|
| **py 0.1.1** | `py-v0.1.1` | 2026-12-01 | 2026-12-01 | PyPI | Fix: `session_usd` sí bloquea (SoW-OSS-012) |
| **0.5.1** | `v0.5.1` | 2026-12-01 | 2026-12-01 | npm | Fix: `sessionUsd` sí bloquea; `remaining` real con techo por step (SoW-OSS-012) |
| **0.5.0** | `v0.5.0` | 2026-09-13 | 2026-09-14 02:25 UTC | npm | sayay-010: cloud runtimes (KV/D1/Redis storage, agents-cf, langchain, bedrock) |
| **0.4.0** | `v0.4.0` | 2026-09-13 | 2026-09-13 20:03 UTC | npm | sayay-009: local coding agents (burn-rate, step, loop + claude-code/opencode/mcp) |
| **0.3.0** | `v0.3.0` | 2026-08-14 | 2026-08-15 01:31 UTC | npm | `SayayQhawayPlugin` → Qhaway metrics |
| **0.2.0** | `v0.2.0` | 2026-08-02 | 2026-08-02 21:30 UTC | npm | `TokenBudgetExceededException` + Dynamo + CloudWatch |
| **0.1.0** (PyPI) | `v0.1.0-py` | 2026-07-31 | 2026-07-31 ~19:15 UTC | PyPI | Python SDK `sayay 0.1.0` · Memory/File/Redis |
| **0.1.1** | `v0.1.1` | 2026-07-22 | 2026-07-22 23:36 UTC | npm | Fix ESM `type: module` |
| **0.1.0** | `v0.1.0` | 2026-07-22 | 2026-07-22 23:31 UTC | npm | Initial: 308 líneas, zero deps, budgets por user |

> Nota: `v0.2.0` faltaba en `git ls-remote` hasta 2026-08-25 — pusheado con `v0.1.1`.

---

## v0.5.1 — 2026-12-01 — Techo por sesión (SoW-OSS-012)

**Comportamiento corregido** (encontrado en el spike de frames FRM-005, 2026-12-01):
- `check()` ahora evalúa `sessionUsd`. Antes `record()` lo sumaba pero `check()` nunca lo miraba, así que un techo por sesión no bloqueaba jamás. Una llamada que no cabe en lo que queda de la sesión se bloquea (techo duro); warn y degrade siguen los mismos umbrales que daily y monthly.
- Una decisión `allow` informa `remaining` y `total` del techo más ajustado que aplicó. Con solo `perStepCapUsd` devolvía `0`.
- El mensaje de bloqueo por step (y el nuevo de sesión) separa lo gastado del costo de la llamada: `$0.2500 spent + $0.9000 this call > $1.0000 cap`.

**Python (`sayay` en PyPI):** el mismo arreglo de sesión, publicado como **`0.1.1`** (2026-12-01).

**Verificado:** 61 tests (npm) y 12 (Python).

## v0.5.0 — 2026-09-13 — Cloud Runtime Adapters (sayay-010)

**Tag:** `v0.5.0` @ `13e1911` · **npm:** `0.5.0` @ 2026-09-14T02:25:15.396Z · SoW: `sayay-010-cloud-runtime-adapters`

**Qué cambió:**
- Storage `src/storage/` (subpath `./storage`): `KVStorage` (Cloudflare KV, TTL keys) ·
  `D1Storage` (SQLite Workers, upsert atómico + `expires`) · `RedisStorage`
  (`incrbyfloat`/`incrby` + `expire`)
- Adapters: `./agents-cf` (`SayayAgentsPlugin` + `withSayayBudget` sobre `onModelCall`) ·
  `./langchain` (`createSayayCallbackHandler`, duck-typed zero-deps) ·
  `./bedrock` (`createGuardedBedrock` → `guardedInvoke`)
- `docs/guides/runtimes.md` — CF Agents SDK / Bedrock / LangChain / Lambda / K8s in-process
- 59/59 tests (storage mocks + cloud adapters) · smoke subpaths OK

**Por qué importa:**
- Cierra el refocus de sayay-008: el guard core llega a los **runtimes cloud de agentes**
  (Cloudflare Agents SDK, Bedrock AgentCore, LangChain) con la gradación
  warn→degrade→block que los gateways no dan. LiteLLM ⛔ no duplicar.

```ts
import { KVStorage } from '@carloscortezcloud/sayay-guard/storage';
import { withSayayBudget, SayayAgentsPlugin } from '@carloscortezcloud/sayay-guard/agents-cf';
import { createGuardedBedrock } from '@carloscortezcloud/sayay-guard/bedrock';
```

---

## v0.4.0 — 2026-09-13 — Local Coding Agents Guard (sayay-009)

**Tag:** `v0.4.0` @ `0081f4b` · **npm:** `0.4.0` @ 2026-09-13T20:03:10.721Z · SoW: `sayay-009-local-coding-agents`

**Qué cambió:**
- Core `src/index.ts`: `burnRateUsdPerMin` (velocity guard, ventana 5 min) + `perStepCapUsd`
  (`beginStep`/`endStep`, `getUsage(userId, { stepId })`) + `maxLoopRepeats`
  (`trackLoop(userId, fingerprint)`) + `FileStorage` (ledger JSON local) + clock inyectable
- Adapters `src/adapters/`: `claude-code.ts` (`ClaudeCodeGuard`, transcript JSONL → session
  cost, delta-ledger, halt exit 2, subagent fan-out cap) · `opencode.ts`
  (`createSayayOpenCodePlugin`: `chat.message` record + `tool.execute.before` gate) ·
  `mcp.ts` (`SayayMcpServer` stdio JSON-RPC zero-deps: `budget_check`/`budget_record`/`budget_summary`)
- Bins: `sayay-claude-code` + `sayay-mcp` · subpaths `./claude-code` `./opencode` `./mcp`
- 44/44 tests (core burn/step/loop/FileStorage + adapters) · smoke E2E stdio + hooks OK
- Docs `docs/local-agents.md` + `examples/claude-code/` + `examples/opencode/plugin.ts`

**Por qué importa:**
- Lleva la gradación warn→degrade→block a los **local coding agents** (Claude Code, opencode,
  MCP) donde el token bill es el problema #1 del dev — cortar loops y velocity antes de que ardan.
- Trío de loops (2026-09-13): sayay-009 = **cortador** junto a tinkuy-012 (ejecutor) + S086 (consumidor).

```bash
SAYAY_BUDGET_DAILY=5 npx sayay-mcp          # MCP server (Cursor/Zed/custom)
sayay-claude-code                           # Claude Code hook (exit 2 = halt)
```

---

## v0.3.0 — 2026-08-14 — Qhaway Plugin — De guardrail a observabilidad

**Tag:** `v0.3.0` @ `0622e54` · **npm:** `0.3.0` @ 2026-08-15T01:31:49.694Z · **Tarball:** 6 files, 39,690 unpacked

**Qué cambió:**
- `src/qhaway.ts: SayayQhawayPlugin` — `onDecision({ action, userId, cost, budget }) → qhaway_sayay_decisions_total` (zero hard deps, `QhawayStorage`-compatible)
- Helper `sayayDecisionMetric(userId, action)` para `QhawayTracer` + `examples/sayay-qhaway.ts`
- `package.json` exports `import/require/types` + bump `0.2.0 → 0.3.0` · 5 nuevos tests (17/17)

**Por qué importa:**
- Cada decisión `allow/warn/degrade/block` ahora es trazable. Bridge con Tinkuy `0.8.0` `feedback` + Qhaway: `Sayay.check` span correlaciona presupuesto con satisfacción.

```ts
import { SayayGuard } from '@carloscortezcloud/sayay-guard';
import { SayayQhawayPlugin } from '@carloscortezcloud/sayay-guard/qhaway';
import { QhawayTracer } from '@carloscortezcloud/qhaway';

const tracer = new QhawayTracer({ exporter: 'otlp' });
const plugin = new SayayQhawayPlugin(tracer);
const guard = new SayayGuard({
  storage: new MemoryStorage(),
  budget: { dailyUsd: 5.0 },
  onDecision: plugin.onDecision, // → span sayay.check + metric
});

const d = await guard.check('user-123', 0.003);
console.log(d.action, d.reason); // block con razón si excede
```

Ver `examples/sayay-qhaway.ts` · `examples/README.md`.

---

## v0.2.0 — 2026-08-02 — DynamoStorage + CloudWatch + TokenBudgetExceededException

**Tag:** `v0.2.0` @ `8738a33` · **npm:** `0.2.0` @ 2026-08-02T21:30:45.479Z · **Tarball:** 4 files, 32,544 unpacked

**Qué cambió:**
- `TokenBudgetExceededException extends BudgetExceededError` — semántica de *tokens* para agentes que piensan en tokens, backward compatible con `catch (e instanceof BudgetExceededError)`
- `checkOrThrow(userId, cost)` — throw si `block`, ideal para Step Functions `ErrorEquals: TokenBudgetExceededException`
- `DynamoStorage` — `DynamoDB SayayStorage` adapter con lazy `AWS SDK` (`@aws-sdk/client-dynamodb`, `lib-dynamodb`) — no hard dep si usas `MemoryStorage`
- CloudWatch metric emit por decisión (`@aws-sdk/client-cloudwatch` lazy) — `SayayBudgetExceeded`, `SayayDecision`
- 12 tests passing

**Por qué importa:**
- De in-memory a prod: Dynamo persiste budgets multi-instancia sin sticky sessions; CloudWatch te alerta antes de que el usuario se quede sin presupuesto; `checkOrThrow` encaja con `Step Functions ASL`.

```ts
import { DynamoStorage } from '@carloscortezcloud/sayay-guard/storage/dynamo';

const guard = new SayayGuard({
  storage: new DynamoStorage({ tableName: 'sayay-budgets', region: 'us-east-1' }),
  budget: { dailyUsd: 10, monthlyUsd: 100 },
});

try {
  await guard.checkOrThrow('user-42', 0.05);
} catch (e) {
  if (e instanceof TokenBudgetExceededException) {
    // Step Functions: Catch ErrorEquals TokenBudgetExceededException → fallback model
  }
}
```

---

## v0.1.0-py — 2026-07-31 — Python SDK `sayay 0.1.0`

**Tag:** `v0.1.0-py` @ `ef89178` (también `7dfe5b9` en `main`) · **PyPI:** `sayay 0.1.0` · **Files:** `sayay-0.1.0-py3-none-any.whl` + `.tar.gz`

**Qué cambió:**
- `python/src/sayay/core.py` (226 líneas) — `SayayGuard` con `budget: {"daily_usd", "monthly_usd"}`, `on_exceeded: block | degrade | warn`
- `python/src/sayay/storage.py` (114) — `MemoryStorage`, `FileStorage` (JSON), `RedisStorage` (opcional `redis>=4.0`)
- `python/src/sayay/types.py` (86) — `Decision`, `BudgetExceededError`
- `pyproject.toml` — `name = "sayay"`, `version = "0.1.0"`, `requires-python >=3.9`, `optional redis`
- `python/examples/langchain_callback.py`, `strands_agent.py`

**Por qué importa:**
- Paridad TS→Python: mismo contrato `check(user_id, cost) → Decision`, mismos storages, cero deps base. `pip install sayay` para SOFE workers en Python.

```python
import asyncio
from sayay import SayayGuard, MemoryStorage

guard = SayayGuard(storage=MemoryStorage(), budget={"daily_usd": 5.0})

async def main():
    d = await guard.check("user-123", 0.003)
    if d.action == "block":
        raise RuntimeError(d.reason)
    if d.action == "degrade":
        print(f"degrade to {d.suggested_model}")

asyncio.run(main())
```

Ver `python/README.md` + `python/examples/`.

---

## v0.1.1 — 2026-07-22 — ESM fix

**Tag:** `v0.1.1` @ `01502ba` · **npm:** `0.1.1` @ 2026-07-22T23:36:19.309Z · **Tarball:** 4 files, 17,196 unpacked

- `package.json: "type": "module"` — fix ESM para Node 20+ (mismo que Tinkuy 0.1.1 / Styrr 0.1.1)

> Fusionable con 0.1.0 si quieres 4 posts en vez de 5.

---

## v0.1.0 — 2026-07-22 — Initial — 308 líneas, zero deps

**Tag:** `v0.1.0` @ `f80f14d` · **npm:** `0.1.0` @ 2026-07-22T23:31:34.147Z · **Tarball:** 4 files, 17,176 unpacked

- `src/index.ts` 240 líneas — `SayayGuard` con `budget: { dailyUsd, monthlyUsd, perSession }`, `storage: SayayStorage` (Memory pluggable), acciones `allow | warn | degrade | block`, hooks `onExceeded`, `onDegraded`
- `BudgetExceededError`, `Decide()` con `estimatedCost` y `userId` scoped

```ts
import { SayayGuard, MemoryStorage } from '@carloscortezcloud/sayay-guard';

const guard = new SayayGuard({
  storage: new MemoryStorage(),
  budget: { dailyUsd: 5.0, monthlyUsd: 50 },
  degradeToModel: 'meta-llama/llama-3.3-70b:free',
});

const d = await guard.check('user-123', 0.003);
// d.action: allow | warn (80% budget) | degrade (suggest cheaper model) | block
```

---

## Verificación

```bash
git tag --list | sort -V
npm view @carloscortezcloud/sayay-guard versions --json
curl -s https://pypi.org/pypi/sayay/json | jq '{version: .info.version, releases: (.releases | keys)}'
curl -s https://pypi.org/pypi/sayay-guard/json | jq .message  # Not Found (nombre PyPI es sayay)
```
