# MEVO Unified AI Orchestrator — Approved Design

**Date:** 2026-12-13  
**Repository:** `kolelas/Mevo-quant`  
**Design status:** Approved by the user  
**Baseline:** `9352e546f6451609d3bbf193a8f1ae613300af41`

## Intent

MEVO is a professional, real-world trading software development and quantitative research platform. It is not an educational trading app. Its purpose is to let customers develop, validate, research, test and refine trading software through a collection of interconnected specialist terminals.

One central AI Orchestrator owns each project's lifecycle regardless of which terminal the customer uses to begin. The customer should experience one coherent platform, not a set of disconnected applications.

## Goals

- One central orchestrator coordinates every connected MEVO terminal.
- Customers can begin a project in any connected terminal.
- Every project has one durable identity, shared history, version lineage, permissions and results.
- The customer chooses project autonomy at creation or onboarding.
- The orchestrator coordinates specialist work through durable, observable events.
- Strategy Lab remains the development environment.
- Quant Lab remains the research environment for backtesting, optimisation, Monte Carlo and stress testing.
- MEVO Charts remains the charting workspace and offers an optional AI Builder that coordinates the other terminals without requiring the customer to leave Charts.
- Existing terminal functionality is integrated rather than duplicated or rebuilt.
- Additional MEVO terminals can be connected through a stable integration contract.

## Non-goals

- Replacing the existing Strategy Lab, Quant Lab or Charting Terminal.
- Moving backtesting or optimisation into Strategy Lab.
- Requiring ordinary charting users to use AI Builder.
- Requiring customers to manually export/import files or repeat project requirements between terminals.
- Releasing production changes during development without explicit approval.

## Product scope and safety boundary

The product is intended for professional software development and quantitative research. Implementation must preserve truthful distinctions between source validation, simulated tests, historical-data research and any operation not actually performed. Do not fabricate market data, compilation results, test runs or performance results.

This implementation scope supports building and validating trading software and research infrastructure. It does not include live brokerage order placement, real-money automated execution or live trade-copy execution.

## Approved architecture

Use one central orchestrator combined with event-driven coordination.

- **Orchestrator:** authoritative project coordinator; owns workflow state, autonomy policy, routing, approvals, retries and progress reporting.
- **Specialist terminals:** own their domain logic and report work through shared contracts.
- **Shared project infrastructure:** project identity, versions, source artifacts, requirements, test configurations, results, approvals and audit/event history.
- **Event coordination:** durable events describe requested work, accepted handoffs, progress, completion, failure, retry and customer decisions.
- **AI continuity:** one project-aware assistant follows the project across terminals; terminal-specific AI capabilities are tools delegated by the orchestrator, not competing project owners.

## Project autonomy

The customer chooses an autonomy policy when creating or onboarding a project:

1. **Full AI Autonomy:** AI may carry out permitted development and research workflow steps without approval for every routine action. It must preserve version history, explain material decisions and respect hard permission boundaries.
2. **Approval Mode:** routine work may proceed, but material changes and decisions requiring customer attention pause for approval.
3. **Existing Project Assessment:** inspect a new-to-MEVO or semi-finished project, classify its current state, validate its structure and produce a proposed plan before modifying it. This is an onboarding path; after assessment, the customer chooses Full AI Autonomy or Approval Mode.

Autonomy policy is stored with the project and enforced server-side. It is not merely a UI preference. Changing modes must not silently overwrite project artifacts. Original imports and accepted versions remain recoverable.

## Terminal responsibilities

| Terminal | Responsibility |
|---|---|
| MEVO Charts | Charting, project inspection and optional AI Builder entry point |
| Strategy Lab | Strategy, EA and indicator development, source generation and source validation |
| Quant Lab | Backtesting, optimisation, Monte Carlo, stress testing and research reporting |
| AI Orchestrator | Project lifecycle, project memory, autonomy, approvals, routing, event processing and user guidance |

Quant Lab owns all testing and optimisation capabilities. Strategy Lab must not implement duplicate test engines.

## Primary workflow

1. Customer starts in Charts, Strategy Lab, Quant Lab or another connected terminal.
2. Orchestrator creates or resolves the canonical project identity.
3. Customer selects a project type and autonomy policy; existing projects enter assessment first.
4. Orchestrator maintains requirements, current version, project state and workflow history.
5. Orchestrator delegates development to Strategy Lab where needed.
6. Orchestrator delegates historical research to Quant Lab where needed.
7. Quant Lab returns results linked to the exact tested project version, configuration and dataset provenance.
8. Orchestrator reviews results and decides whether to continue, request customer approval, or present findings.
9. Accepted changes return through the appropriate development terminal and are retested.
10. Project can be opened in Charts for inspection, visualisation and supported simulated demonstrations.

The same workflow applies regardless of the starting terminal.

## Shared project record

A canonical project record must include:
- Stable project ID and owner.
- Project type, description and requirements.
- Entry terminal and current workspace.
- Autonomy mode and policy version.
- Current version and immutable version history.
- Source artifacts and content hashes.
- Terminal handoff records.
- Test configurations, dataset identity/provenance and results.
- AI proposals, decisions, explanations and customer approvals/rejections.
- Durable event history, workflow state and timestamps.

Test results must be traceable to the exact source version, parameter set, test configuration and dataset. Results must never be attached to a different version by assumption.

## Existing repository context

The current development branch already contains:
- Strategy Lab project CRUD, versioning, source generation, validation and AI proposals.
- Strategy Lab to Quant Lab package preparation at `src/strategyLab/quantLabPackage.ts`.
- Strategy Lab API routes and store under `server/strategyLabRoutes.ts` and `server/strategyLabStore.ts`.
- Quant Lab strategy import in `src/eaTestBench/engine/strategyImport.ts` and the Quant Lab application in `src/eaTestBench/EaTestBenchApp.tsx`.
- Charting workspace at `src/pages/ChartingWorkspacePage.tsx` and chart engine under `src/charting`.
- Firebase client/Firestore use in `src/eaTestBench/firebase.ts`; Firebase Admin dependencies and initialization patterns exist in server-side Quant Lab code.
- Current Strategy Lab export state is `fixture-validated-awaiting-quant-lab-repo`, not a completed import.
- `vercel.json` currently rewrites all routes to `index.html`; the Express routes mounted in `server.ts` are not automatically available on the static Vercel deployment. Backend hosting/routing must be resolved before hosted orchestrator workflows can be considered operational.
- Strategy Lab and central authentication stores currently use local JSON persistence. That is not a sufficient durable shared store for hosted multi-terminal orchestration.

The implementation must inspect exact current code before changing any of these areas.

## Reliability requirements

- Durable, idempotent event handling.
- Safe retries and duplicate-event suppression.
- Explicit queued, running, waiting-for-approval, completed, failed and cancelled states.
- Version and artifact integrity checks at every handoff.
- Recovery from interrupted jobs.
- No silent fallback that claims an unavailable terminal performed work.
- Clear customer-facing progress and actionable error messages.
- Server-side enforcement of project ownership and autonomy permissions.
- Traceable audit history for material project changes and approvals.

## Design decisions left to implementation

- Select and implement the durable project/event persistence adapter using the existing configured Firebase infrastructure where suitable; do not rely on local JSON files for hosted multi-user project state.
- Define versioned contracts and migration strategy.
- Resolve backend hosting/routing for production-like hosted use without deploying during development.
- Keep terminal-specific APIs behind adapters so future terminals can connect without changing the orchestrator's core model.

## Delivery principles

- Work only in the existing `Mevo-quant` repository.
- Continue on `codex/strategy-lab-phase1-current`; do not commit to `main`.
- Do not deploy unless explicitly approved.
- Preserve existing terminal layouts and working capabilities.
- Use test-first development, focused commits and independent verification.
- Build in independently testable workstreams: orchestrator foundation; Strategy Lab/Quant Lab integration; Charts AI Builder integration.
