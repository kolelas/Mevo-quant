import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity, ArrowLeft, AlertCircle, CheckCircle2, Clock3, RefreshCw, ShieldCheck,
  Sparkles, ClipboardCheck, CircleHelp, XCircle,
} from 'lucide-react';
import type { MevoProjectRecord, ProjectEvent, ProjectAutonomyMode, ProjectPlan } from '../../orchestrator/types';
import { orchestratorClient } from '../../orchestrator/orchestratorClient';

interface ProjectStatusPanelProps { projectId: string; onBack?: () => void; }

const stateLabel: Record<string, string> = {
  queued: 'Queued', running: 'In progress', 'waiting-approval': 'Waiting for your review',
  completed: 'Completed', failed: 'Failed', cancelled: 'Cancelled',
};
const terminalLabel = (value: string) => value.replace('-', ' ');

function eventLabel(event: ProjectEvent): string {
  const labels: Record<string, string> = {
    'project.created': 'Project created',
    'project.assessment.completed': 'Existing project assessment completed',
    'project.action.requested': 'Project action requested',
    'project.plan.proposed': 'AI project plan generated',
    'approval.requested': 'Approval requested',
    'approval.accepted': 'Plan accepted',
    'approval.rejected': 'Plan rejected',
    'terminal.handoff.requested': 'Sent to specialist terminal',
    'terminal.handoff.accepted': 'Terminal accepted the project',
    'terminal.progress': 'Terminal reported progress',
    'terminal.completed': 'Terminal completed its task',
    'terminal.failed': 'Terminal reported a failure',
  };
  return labels[event.eventType] || event.eventType;
}

export function ProjectStatusPanel({ projectId, onBack }: ProjectStatusPanelProps) {
  const [project, setProject] = useState<MevoProjectRecord | null>(null);
  const [events, setEvents] = useState<ProjectEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [goal, setGoal] = useState('');
  const [context, setContext] = useState('');
  const [assessment, setAssessment] = useState('');
  const [findings, setFindings] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [projectResponse, timelineResponse] = await Promise.all([
        orchestratorClient.getProject(projectId), orchestratorClient.getTimeline(projectId),
      ]);
      setProject(projectResponse.project); setEvents(timelineResponse.events);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load project status.');
    } finally { setLoading(false); }
  }, [projectId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const latestPlanEvent = useMemo(
    () => events.find((event) => event.eventType === 'project.plan.proposed'
      && event.payload.plan && typeof event.payload.plan === 'object'),
    [events],
  );
  const latestPlan = latestPlanEvent?.payload.plan as ProjectPlan | undefined;
  const planDecision = latestPlan
    ? events.find((event) => (event.eventType === 'approval.accepted' || event.eventType === 'approval.rejected')
      && event.payload.planId === latestPlan.id)
    : undefined;
  const awaitingReview = Boolean(latestPlan && latestPlan.status === 'ready-for-review' && !planDecision);

  const changeMode = async (mode: ProjectAutonomyMode) => {
    if (!project || project.autonomyMode === mode) return;
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await orchestratorClient.updateAutonomy(project.id, mode, project.revision);
      setProject(response.project); setMessage('Project autonomy mode updated.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update project autonomy.'); }
    finally { setBusy(false); }
  };

  const generatePlan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goal.trim()) { setError('Describe what the AI should plan before continuing.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      await orchestratorClient.generatePlan(projectId, { prompt: goal.trim(), context: context.trim() || undefined });
      setGoal(''); setContext('');
      setMessage('AI plan generated and saved to the project history.');
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to generate the project plan.'); }
    finally { setBusy(false); }
  };

  const submitAssessment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!assessment.trim()) { setError('Enter an assessment summary before continuing.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await orchestratorClient.assessExistingProject(projectId, {
        summary: assessment.trim(),
        findings: findings.split('\n').map((item) => item.trim()).filter(Boolean),
      });
      setProject(response.project); setAssessment(''); setFindings('');
      setMessage('Assessment recorded. The project is now eligible for planning.');
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save the assessment.'); }
    finally { setBusy(false); }
  };

  const decidePlan = async (decision: 'accepted' | 'rejected') => {
    if (!latestPlan) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await orchestratorClient.decidePlan(projectId, latestPlan.id, decision);
      setMessage(decision === 'accepted'
        ? 'Plan accepted. This records approval only; it does not execute tasks or modify source files.'
        : 'Plan rejected. No tasks were executed and no source files were changed.');
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to record the plan decision.'); }
    finally { setBusy(false); }
  };

  if (loading && !project) return <div className="mevo-orchestrator-card"><div className="mevo-orchestrator-loading">Loading project status…</div></div>;

  return (
    <section className="mevo-orchestrator-card" aria-labelledby="mevo-project-status-title">
      <div className="mevo-orchestrator-status-top">
        {onBack && <button type="button" className="mevo-orchestrator-back" onClick={onBack}><ArrowLeft size={15} /> All projects</button>}
        <button type="button" className="mevo-orchestrator-icon-button" onClick={() => void refresh()} aria-label="Refresh project status" disabled={loading}><RefreshCw size={15} /></button>
      </div>
      {error && <div className="mevo-orchestrator-errors" role="alert"><AlertCircle size={15} />{error}</div>}
      {project && <>
        <div className="mevo-orchestrator-eyebrow">CENTRAL PROJECT CONTROL</div>
        <h2 id="mevo-project-status-title">{project.name}</h2>
        <p className="mevo-orchestrator-subtitle">{project.description}</p>
        <div className="mevo-orchestrator-status-grid">
          <div><small>Project status</small><strong><Activity size={14} /> {stateLabel[project.workflowState] || project.workflowState}</strong></div>
          <div><small>Current terminal</small><strong>{terminalLabel(project.currentTerminal)}</strong></div>
          <div><small>Current version</small><strong>{project.currentVersionId}</strong></div>
        </div>

        <div className="mevo-orchestrator-autonomy">
          <div><strong>Project autonomy</strong><small>This setting follows the project across all terminals.</small></div>
          <div className="mevo-orchestrator-mode-switch">
            <button type="button" disabled={busy} aria-pressed={project.autonomyMode === 'full-auto'} className={project.autonomyMode === 'full-auto' ? 'is-selected' : ''} onClick={() => void changeMode('full-auto')}>Full AI</button>
            <button type="button" disabled={busy} aria-pressed={project.autonomyMode === 'approval-required'} className={project.autonomyMode === 'approval-required' ? 'is-selected' : ''} onClick={() => void changeMode('approval-required')}>Approval</button>
          </div>
        </div>

        {project.onboardingState === 'assessment-required' && (
          <div className="mevo-orchestrator-assessment">
            <div className="mevo-orchestrator-section-heading"><span><ClipboardCheck size={14} /> Existing project assessment</span><small>Required before planning</small></div>
            <p>Review the current source, structure and known limitations. Record what exists before asking the AI to plan changes.</p>
            <form onSubmit={submitAssessment} className="mevo-orchestrator-form">
              <label className="mevo-orchestrator-field"><span>Assessment summary</span>
                <textarea value={assessment} onChange={(event) => setAssessment(event.target.value)} rows={3} maxLength={5000} placeholder="What is already built, what works, what is incomplete, and what needs attention?" />
              </label>
              <label className="mevo-orchestrator-field"><span>Findings (one per line)</span>
                <textarea value={findings} onChange={(event) => setFindings(event.target.value)} rows={3} maxLength={5000} placeholder="Known defects, missing pieces, dependencies…" />
              </label>
              <button className="mevo-orchestrator-button is-primary" disabled={busy} type="submit">{busy ? 'Saving assessment…' : 'Save assessment'}</button>
            </form>
          </div>
        )}

        {project.onboardingState !== 'assessment-required' && (
          <div className="mevo-orchestrator-plan-builder">
            <div className="mevo-orchestrator-section-heading"><span><Sparkles size={14} /> Central AI planner</span><small>Gemini · structured project plan</small></div>
            <form className="mevo-orchestrator-form" onSubmit={generatePlan}>
              <label className="mevo-orchestrator-field"><span>What should the AI plan?</span>
                <textarea value={goal} onChange={(event) => setGoal(event.target.value)} rows={3} maxLength={6000} placeholder="Describe the next goal, feature, research task or development milestone…" />
              </label>
              <label className="mevo-orchestrator-field"><span>Additional project context <em>optional</em></span>
                <textarea value={context} onChange={(event) => setContext(event.target.value)} rows={2} maxLength={8000} placeholder="Existing requirements, constraints, decisions or source references…" />
              </label>
              <div className="mevo-orchestrator-plan-actions">
                <small>Plans are saved to project history and tied to the current version.</small>
                <button className="mevo-orchestrator-button is-primary" disabled={busy || !goal.trim()} type="submit">{busy ? 'Planning…' : 'Generate project plan'} <Sparkles size={14} /></button>
              </div>
            </form>
          </div>
        )}

        {latestPlan && (
          <div className="mevo-orchestrator-plan">
            <div className="mevo-orchestrator-section-heading">
              <span>Latest AI project plan</span>
              <small>{new Date(latestPlan.createdAt).toLocaleString()}</small>
            </div>
            <p className="mevo-orchestrator-plan-summary">{latestPlan.summary}</p>
            <div className="mevo-orchestrator-plan-meta"><span>{latestPlan.milestones.length} milestones</span><span>{latestPlan.model}</span><span>Version {latestPlan.projectVersionId}</span></div>
            <div className="mevo-orchestrator-milestones">
              {latestPlan.milestones.map((milestone, index) => (
                <article className="mevo-orchestrator-milestone" key={milestone.id}>
                  <div className="mevo-orchestrator-milestone-top"><span>{String(index + 1).padStart(2, '0')}</span><strong>{milestone.title}</strong><small>{terminalLabel(milestone.terminal)}</small></div>
                  <p>{milestone.description}</p>
                  <div className="mevo-orchestrator-milestone-lists">
                    <div><b>Deliverables</b>{milestone.deliverables.map((item) => <span key={item}>• {item}</span>)}</div>
                    <div><b>Acceptance criteria</b>{milestone.acceptanceCriteria.map((item) => <span key={item}>• {item}</span>)}</div>
                  </div>
                </article>
              ))}
            </div>
            <div className="mevo-orchestrator-plan-columns">
              <div><strong>Assumptions</strong>{latestPlan.assumptions.length ? latestPlan.assumptions.map((item) => <span key={item}>{item}</span>) : <span>None recorded</span>}</div>
              <div><strong>Risks</strong>{latestPlan.risks.length ? latestPlan.risks.map((item) => <span key={item}>{item}</span>) : <span>None recorded</span>}</div>
              <div><strong>Open questions</strong>{latestPlan.openQuestions.length ? latestPlan.openQuestions.map((item) => <span key={item}>{item}</span>) : <span>None recorded</span>}</div>
            </div>
            {awaitingReview && project.autonomyMode === 'approval-required' && (
              <div className="mevo-orchestrator-plan-review">
                <div><CircleHelp size={16} /><span><strong>Decision required</strong><small>Review the plan before any future workflow is considered. Accepting records your decision only; it does not run tasks.</small></span></div>
                <div className="mevo-orchestrator-plan-actions">
                  <button type="button" className="mevo-orchestrator-button is-secondary" disabled={busy} onClick={() => void decidePlan('rejected')}><XCircle size={14} /> Reject plan</button>
                  <button type="button" className="mevo-orchestrator-button is-primary" disabled={busy} onClick={() => void decidePlan('accepted')}><CheckCircle2 size={14} /> Accept plan</button>
                </div>
              </div>
            )}
            {planDecision && (
              <div className={planDecision.eventType === 'approval.accepted' ? 'mevo-orchestrator-success' : 'mevo-orchestrator-notice'}>
                {planDecision.eventType === 'approval.accepted' ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                Plan {planDecision.eventType === 'approval.accepted' ? 'accepted' : 'rejected'} · {new Date(planDecision.createdAt).toLocaleString()}
              </div>
            )}
            <div className="mevo-orchestrator-scope"><ShieldCheck size={14} /><span>{latestPlan.scopeBoundaries.join(' ')}</span></div>
          </div>
        )}

        {message && <div className="mevo-orchestrator-success"><CheckCircle2 size={15} /> {message}</div>}
        <div className="mevo-orchestrator-timeline">
          <div className="mevo-orchestrator-section-heading"><span>Project activity</span><small>{events.length} events</small></div>
          {events.length === 0 ? <p className="mevo-orchestrator-empty">No project activity has been recorded yet.</p> : events.map((event) => (
            <div className="mevo-orchestrator-event" key={event.id}>
              <span className={'mevo-orchestrator-event-dot is-' + event.status} />
              <div><strong>{eventLabel(event)}</strong><small>{new Date(event.createdAt).toLocaleString()}</small></div>
              <span className="mevo-orchestrator-event-state">{event.status}</span>
            </div>
          ))}
        </div>
        <div className="mevo-orchestrator-footnote"><ShieldCheck size={14} /> Decisions are version-bound and recorded. Approval does not trigger source changes or task execution.</div>
      </>}
    </section>
  );
}
