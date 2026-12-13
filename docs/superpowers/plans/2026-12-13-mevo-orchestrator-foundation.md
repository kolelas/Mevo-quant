# MEVO Orchestrator Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish one durable, project-aware MEVO Orchestrator with project identity, autonomy policy, event lifecycle and approval controls.

**Architecture:** Add a server-owned orchestration domain with explicit interfaces for project storage, event persistence, autonomy policy and terminal adapters. Use the repository's existing Firebase infrastructure for hosted persistence where its configured server-side credentials and deployment environment support it; isolate persistence behind interfaces and test with deterministic in-memory adapters.

**Tech Stack:** TypeScript, Express, existing Firebase Admin/Firestore infrastructure, Node test runner via `tsx`, existing React/TypeScript frontend.

**Spec:** `docs/superpowers/specs/2026-12-13-mevo-unified-ai-orchestrator-design.md`

## Global Constraints

- Work only in `kolelas/Mevo-quant`, branch `codex/strategy-lab-phase1-current`.
- Do not modify `main` or deploy.
- Strategy Lab builds; Quant Lab owns backtesting, optimisation, Monte Carlo and stress testing.
- Project autonomy is server-enforced and persisted per project.
- Existing projects must be assessed before any modification.
- Preserve original artifacts and immutable accepted versions.
- No live brokerage order placement or real-money automated execution.
- Never label synthetic data or unperformed work as real results.

## Review Focus

- Duplicate event delivery must not duplicate project mutations; test idempotency using the same event ID.
- Stale version handoffs must be rejected; test a command referencing a superseded version.
- Missing/invalid autonomy mode must fail closed to approval-required behavior; test omitted and unknown values.
- A failed storage write must not report a successful project transition; test adapter failure.
- A retry after process interruption must resume from durable state without repeating a completed side effect; test replayed event sequence.

---

### Task 1: Define orchestration domain contracts

**Files:**
- Create: `src/orchestrator/types.ts`
- Create: `src/orchestrator/contracts.ts`
- Test: `src/orchestrator/contracts.test.ts`

**Interfaces:**
- `ProjectAutonomyMode = 'full-auto' | 'approval-required'`
- `ProjectOnboardingState = 'new' | 'assessment-required' | 'assessed'`
- `WorkflowState = 'queued' | 'running' | 'waiting-approval' | 'completed' | 'failed' | 'cancelled'`
- `MevoProjectRecord` includes stable ID, owner ID, type, start terminal, autonomy mode, onboarding state, current version ID and timestamps.
- `ProjectEvent` includes event ID, project ID, project version, event type, payload, status, created/processed timestamps and idempotency key.
- `ProjectStore`, `EventStore` and `TerminalAdapter` interfaces expose typed async operations.

- [ ] Write tests for valid project states, required identity/version fields and supported event transitions.
- [ ] Run `bun run test` and confirm the new tests fail before implementation.
- [ ] Implement the domain types and runtime validators without coupling them to Express or React.
- [ ] Run the focused test and full `bun run test`.
- [ ] Commit the contract and tests.

### Task 2: Implement autonomy policy evaluation

**Files:**
- Create: `src/orchestrator/autonomyPolicy.ts`
- Test: `src/orchestrator/autonomyPolicy.test.ts`

**Interfaces:**
- `evaluateProjectAction(input: { mode: ProjectAutonomyMode; action: ProjectAction; onboardingState: ProjectOnboardingState }): { decision: 'allow' | 'require-approval' | 'deny'; reason: string }`
- Project actions distinguish routine internal processing, source modification, version acceptance, destructive replacement and external terminal delegation.

- [ ] Test Full AI mode for permitted routine workflow actions.
- [ ] Test Approval Mode for material changes and customer-attention actions.
- [ ] Test that an unassessed existing project cannot be modified in either mode.
- [ ] Test that destructive replacement is denied unless a separate explicit confirmation contract exists.
- [ ] Implement the pure policy evaluator and run focused/full tests.
- [ ] Commit.

### Task 3: Add durable project and event stores

**Files:**
- Create: `server/orchestrator/orchestratorStore.ts`
- Create: `server/orchestrator/firestoreOrchestratorStore.ts`
- Create: `server/orchestrator/firestoreAdmin.ts` (or reuse an existing server-side Firebase Admin initializer after inspection)
- Test: `server/orchestrator/orchestratorStore.test.ts`

**Interfaces:**
- `OrchestratorStore` implements `ProjectStore` and `EventStore`.
- Required operations: create/get/list project, update project with expected-version check, append event idempotently, claim queued event, complete/fail event, list project events.
- Storage paths must be namespaced by owner and project; validate owner on every read/write.

- [ ] Write adapter contract tests for ownership isolation, duplicate event IDs, version conflicts and transaction failures.
- [ ] Confirm configured Firebase Admin project/database access and deployment environment requirements; do not expose service credentials in client code.
- [ ] Implement Firestore adapter using transactions for version checks and event idempotency.
- [ ] Run adapter tests against a deterministic test adapter/emulator when available; document any unavailable emulator dependency rather than claiming a live Firestore test.
- [ ] Commit.

### Task 4: Implement orchestrator service and event lifecycle

**Files:**
- Create: `server/orchestrator/orchestratorService.ts`
- Create: `server/orchestrator/eventProcessor.ts`
- Test: `server/orchestrator/orchestratorService.test.ts`
- Test: `server/orchestrator/eventProcessor.test.ts`

**Interfaces:**
- `createProject(input, actor)`
- `assessExistingProject(projectId, assessmentInput, actor)`
- `requestProjectAction(projectId, action, expectedVersion, actor)`
- `recordTerminalEvent(event, actor)`
- `getProjectTimeline(projectId, actor)`
- Event processor claims events with leases and idempotency keys; terminal side effects are invoked only after successful claim.

- [ ] Test creation from each supported starting terminal.
- [ ] Test assessment-required gating for imported/semi-finished projects.
- [ ] Test duplicate delivery, retries, stale versions and interrupted processing.
- [ ] Implement service and event processor using store/policy contracts.
- [ ] Run focused and full test suites.
- [ ] Commit.

### Task 5: Expose authenticated orchestrator API

**Files:**
- Create: `server/orchestrator/orchestratorRoutes.ts`
- Modify: `server.ts`
- Create: `server/orchestrator/orchestratorRoutes.test.ts`

**Interfaces:**
- `POST /api/v1/orchestrator/projects`
- `GET /api/v1/orchestrator/projects/:projectId`
- `PATCH /api/v1/orchestrator/projects/:projectId/autonomy`
- `POST /api/v1/orchestrator/projects/:projectId/assessment`
- `GET /api/v1/orchestrator/projects/:projectId/timeline`
- Routes use the existing central-user resolution pattern and enforce owner isolation server-side.

- [ ] Test unauthenticated, unauthorized, owner and admin access.
- [ ] Test invalid autonomy values, missing fields and version conflicts.
- [ ] Mount the router in `server.ts` with injected store/service dependencies.
- [ ] Run tests, TypeScript check and production build.
- [ ] Commit.

### Task 6: Add project setup and orchestrator status UI

**Files:**
- Create: `src/orchestrator/orchestratorClient.ts`
- Create: `src/components/orchestrator/ProjectSetupFlow.tsx`
- Create: `src/components/orchestrator/ProjectStatusPanel.tsx`
- Modify: `src/App.tsx` only if a shared route is needed.
- Test: component tests using the repository's established test approach.

- [ ] Test project setup validation for new and existing project paths.
- [ ] Test required autonomy selection and assessment-first behavior.
- [ ] Implement setup UI and project status/timeline UI using existing MEVO design tokens.
- [ ] Add a reusable entry point that terminal pages can invoke without forcing all users into AI.
- [ ] Run `bun run test`, `bun run lint` and `bun run build`.
- [ ] Commit.

### Task 7: Hosted API readiness and integration verification

**Files:**
- Inspect/modify: `vercel.json`, server deployment configuration and relevant CI workflow only after selecting a supported hosting arrangement.
- Test: route-level integration tests and deployment configuration tests.

- [ ] Verify how the existing Express server is hosted; the current `vercel.json` rewrites all paths to `index.html`, so frontend rewrites alone do not expose Express API routes.
- [ ] Choose a backend hosting/routing solution compatible with the current repository and configured Firebase environment; record the decision before implementation.
- [ ] Add health/readiness checks for orchestrator storage and event processing.
- [ ] Verify API routes return JSON in the target hosted preview environment without deploying to production.
- [ ] Run complete CI checks and record exact results.
- [ ] Commit.

## Handoff

This foundation must pass its tests before terminal adapters are connected. No production deployment is included.
