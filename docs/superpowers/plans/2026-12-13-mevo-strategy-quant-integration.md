# MEVO Strategy Lab and Quant Lab Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect Strategy Lab and Quant Lab through the central orchestrator so customers can send a project for research and receive traceable results without manual file transfers or leaving the MEVO website.

**Architecture:** Keep Strategy Lab as the source-development terminal and Quant Lab as the research terminal. Replace the current fixture-only export state with a versioned handoff adapter that converts and validates the existing Strategy Specification into Quant Lab's import contract. Every request/result is linked to a canonical project version, dataset provenance and test configuration.

**Tech Stack:** TypeScript, existing Strategy Lab schema/generator, Quant Lab strategy import and research engine, Express APIs, orchestrator contracts.

**Spec:** `docs/superpowers/specs/2026-12-13-mevo-unified-ai-orchestrator-design.md`

## Global Constraints

- Work only in `kolelas/Mevo-quant`, branch `codex/strategy-lab-phase1-current`.
- Do not modify `main` or deploy.
- Orchestrator foundation plan must be completed first.
- Strategy Lab does not execute backtests, optimisation, Monte Carlo or stress tests.
- Quant Lab owns all research execution and reports.
- Preserve exact source version and immutable source artifacts.
- Clearly distinguish native execution, supported simulation, synthetic fixtures and unperformed operations.
- No live brokerage order placement or real-money automated execution.

## Review Focus

- A strategy with unsupported specification features must be rejected with actionable diagnostics, not silently simplified; test unsupported indicator/rule combinations.
- A result for an older source version must not appear as the current version's result; test stale-version result delivery.
- Imported parameters must preserve names, types, defaults and supported ranges; test int/double/bool/string cases.
- Missing or synthetic dataset provenance must be visible in the result envelope; test each provenance class.
- Replayed handoff events must not start duplicate research jobs; test idempotency keys.

---

### Task 1: Map and test the existing Strategy Lab → Quant Lab contract

**Files:**
- Inspect: `src/strategyLab/types.ts`
- Inspect: `src/strategyLab/quantLabPackage.ts`
- Inspect: `src/eaTestBench/engine/strategyImport.ts`
- Inspect: `src/eaTestBench/types/quant.ts`
- Test: `src/strategyLab/quantLabPackage.test.ts` (create if absent)

- [ ] Add characterization tests for the current package fields and Quant Lab parser behavior.
- [ ] Identify fields that cannot be represented in `StrategyDefinition` and produce an explicit compatibility matrix.
- [ ] Run focused tests to establish the current baseline.
- [ ] Commit the contract tests and compatibility matrix documentation.

### Task 2: Implement a versioned Quant Lab adapter

**Files:**
- Create: `src/integrations/quantLab/strategyLabAdapter.ts`
- Create: `src/integrations/quantLab/strategyLabAdapter.test.ts`
- Modify: `src/strategyLab/quantLabPackage.ts`
- Modify: `src/strategyLab/types.ts` only for backwards-compatible transport metadata if needed.

**Interfaces:**
- `adaptStrategyLabProject(input: { project: StrategyLabProject; projectVersionId: string }): QuantLabHandoffEnvelope`
- `validateQuantLabHandoff(input: unknown): { valid: boolean; errors: AdapterDiagnostic[] }`
- Envelope contains project ID, immutable version ID, source hash, schema/package version, generated source artifact, mapped strategy definition, parameter definitions, compatibility diagnostics and source metadata.

- [ ] Test valid strategy, EA and indicator project types.
- [ ] Test unsupported mappings fail explicitly without dropping logic.
- [ ] Test stable content hashes and repeatable adapter output.
- [ ] Implement adapter and strict runtime validation.
- [ ] Replace fixture-only transport marker with explicit states: prepared, accepted, rejected, running, completed, failed.
- [ ] Run tests and commit.

### Task 3: Add orchestrator-owned research handoff

**Files:**
- Create: `server/integrations/quantLab/quantLabAdapter.ts`
- Modify: `server/orchestrator/orchestratorService.ts`
- Modify: `server/orchestrator/eventProcessor.ts`
- Modify: `server/strategyLabRoutes.ts` only to delegate handoff initiation to the orchestrator.
- Test: `server/integrations/quantLab/quantLabAdapter.test.ts`

**Interfaces:**
- `submitResearchJob(projectId, versionId, request, actor): Promise<ResearchJobRecord>`
- `getResearchJob(jobId, actor): Promise<ResearchJobRecord>`
- `getResearchResults(projectId, versionId, actor): Promise<ResearchResultRecord[]>`
- Handoff adapter calls Quant Lab's existing internal service/API boundary; it must not import React UI code.

- [ ] Test ownership, stale version, invalid envelope and duplicate submission rejection.
- [ ] Test job state transitions and failure reporting.
- [ ] Implement adapter and orchestrator event routing.
- [ ] Ensure the Quant Lab request identifies test type, parameters, symbol/timeframe, date window and dataset provenance.
- [ ] Run focused/full tests and commit.

### Task 4: Connect Quant Lab research execution and result reporting

**Files:**
- Modify: `server/eaTestBenchRoutes.ts` or extract focused research route handlers into `server/quantLabResearchRoutes.ts`.
- Modify: `src/eaTestBench/engine/strategyImport.ts` only where adapter compatibility requires it.
- Modify: `src/eaTestBench/EaTestBenchApp.tsx` and focused Quant Lab views for incoming orchestrated jobs.
- Test: route and research adapter tests.

- [ ] Test imported project job runs through the existing Quant Lab research path.
- [ ] Test result envelope includes source version/hash, test configuration, dataset ID/provenance, engine status and metrics.
- [ ] Test unperformed native MT5 operations remain explicitly marked not performed.
- [ ] Implement incoming job display and return of completed results to the orchestrator.
- [ ] Confirm all backtesting, optimisation, Monte Carlo and stress testing remain inside Quant Lab.
- [ ] Run tests, TypeScript check and production build; commit.

### Task 5: Add cross-terminal workflow controls

**Files:**
- Modify: `src/components/strategyLab/StrategyLabWorkspace.tsx`
- Modify: `src/components/strategyLab/ValidationAndExportDrawer.tsx`
- Modify: relevant Quant Lab project/workspace components.
- Create or modify: shared orchestrator project status components.

- [ ] Test that a customer can request Quant Lab research from Strategy Lab without downloading files.
- [ ] Test that status, approval requests and results update from the canonical project timeline.
- [ ] Implement quick actions for send to research, view job, review results and return to development.
- [ ] Ensure quick actions do not duplicate Quant Lab engines or imply that Strategy Lab ran tests.
- [ ] Run full CI and commit.

## Handoff

Requires the orchestrator foundation. The resulting workflow must be verifiable from a single project identity and exact source version.
