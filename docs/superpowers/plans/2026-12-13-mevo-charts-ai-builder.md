# MEVO Charts Optional AI Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an optional AI Builder to MEVO Charts that lets a customer initiate a strategy, EA or indicator project and have the central orchestrator coordinate Strategy Lab and Quant Lab without leaving Charts.

**Architecture:** Keep ordinary charting unchanged. Add an opt-in AI Builder panel that creates or opens a canonical orchestrated project, displays the project autonomy mode and progress, and provides access to development artifacts and research results. AI Builder is a client of the central orchestrator, not an independent AI agent.

**Tech Stack:** React 19, TypeScript, React Router 7, existing Charting Terminal components/styles, orchestrator API/client and existing Strategy Lab/Quant Lab integration adapters.

**Spec:** `docs/superpowers/specs/2026-12-13-mevo-unified-ai-orchestrator-design.md`

## Global Constraints

- Work only in `kolelas/Mevo-quant`, branch `codex/strategy-lab-phase1-current`.
- Do not modify `main` or deploy.
- Orchestrator foundation and Strategy Lab/Quant Lab integration plans must be completed first.
- AI Builder is optional; standard charting must work without opening or configuring it.
- Starting in Charts creates the same canonical project used by all other terminals.
- The orchestrator retains project autonomy, memory, permissions and workflow ownership.
- Display truthful data provenance and execution state.
- No live brokerage order placement or real-money automated execution.

## Review Focus

- AI Builder unavailable or API offline must not break ordinary charting; test rejected and timed-out requests.
- User opening a project without ownership must receive a safe not-found/forbidden result; test cross-user project IDs.
- A project waiting for approval must not be displayed as running or completed; test every workflow state.
- Returning to Charts must preserve project/version identity; test route round-trip.
- Synthetic chart data must not be described as observed historical market data; test status labels.

---

### Task 1: Add optional AI Builder entry point

**Files:**
- Modify: `src/pages/ChartingWorkspacePage.tsx`
- Create: `src/components/orchestrator/ChartAiBuilderEntry.tsx`
- Modify: `src/charting/styles/charting-theme.css`
- Test: component tests for visibility and opt-in behavior.

- [ ] Test ordinary charting renders with AI Builder closed and no orchestrator API request.
- [ ] Test opening the AI Builder is an explicit user action.
- [ ] Implement a compact, professional AI Builder entry point consistent with the existing Charting Terminal visual system.
- [ ] Ensure existing chart tools, saved layouts and News Calendar navigation remain unchanged.
- [ ] Run focused tests and commit.

### Task 2: Implement Charts project creation and continuation

**Files:**
- Create: `src/components/orchestrator/ChartAiBuilderPanel.tsx`
- Modify: `src/orchestrator/orchestratorClient.ts`
- Modify: `src/pages/ChartingWorkspacePage.tsx`
- Test: project creation and continuation component tests.

- [ ] Test new project creation with project type, project description and selected autonomy mode.
- [ ] Test existing/semi-finished project enters assessment before modifications.
- [ ] Test reopening an existing canonical project from Charts does not create a duplicate.
- [ ] Implement project setup and continuation using orchestrator APIs only.
- [ ] Run tests and commit.

### Task 3: Display shared progress, approvals and artifacts

**Files:**
- Modify: `src/components/orchestrator/ProjectStatusPanel.tsx`
- Create: `src/components/orchestrator/ProjectArtifactPanel.tsx`
- Modify: `src/pages/ChartingWorkspacePage.tsx`
- Test: timeline and approval UI tests.

- [ ] Test queued, running, waiting-approval, completed, failed and cancelled states.
- [ ] Test approval-mode requests display the requested decision and block dependent steps until resolved.
- [ ] Test artifact/result links resolve to the exact canonical project version.
- [ ] Implement progress, approval and artifact views with clear next-step guidance.
- [ ] Run tests and commit.

### Task 4: Return completed projects to Charts

**Files:**
- Modify: `src/pages/ChartingWorkspacePage.tsx`
- Modify: `src/App.tsx` if project-specific chart routes are needed.
- Modify: chart workspace project loading adapter.
- Test: project round-trip and version identity.

- [ ] Test project opened from Charts, handed to Strategy Lab and Quant Lab, then returned to Charts retains project ID and exact version.
- [ ] Implement project-linked chart inspection and supported simulated visualisation.
- [ ] Ensure ordinary chart users are not forced into project mode.
- [ ] Run full tests, TypeScript check and production build.
- [ ] Commit.

## Handoff

Requires both the orchestrator foundation and Strategy Lab/Quant Lab integration. The AI Builder must remain an optional Charts feature, with all project coordination delegated to the central orchestrator.
