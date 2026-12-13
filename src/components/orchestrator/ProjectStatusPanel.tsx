import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowLeft, CheckCircle2, Clock3, RefreshCw, ShieldCheck } from 'lucide-react';
import type { MevoProjectRecord, ProjectEvent, ProjectAutonomyMode } from '../../orchestrator/types';
import { orchestratorClient } from '../../orchestrator/orchestratorClient';

interface ProjectStatusPanelProps {
  projectId: string;
  onBack?: () => void;
}

const stateLabel: Record<string, string> = {
  queued: 'Queued',
  running: 'In progress',
  'waiting-approval': 'Waiting for your approval',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

function eventLabel(event: ProjectEvent): string {
  const labels: Record<string, string> = {
    'project.created': 'Project created',
    'project.assessment.completed': 'Existing project assessment completed',
    'project.action.requested': 'Project action requested',
    'approval.requested': 'Approval requested',
    'approval.accepted': 'Approval granted',
    'approval.rejected': 'Approval rejected',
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

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projectResponse, timelineResponse] = await Promise.all([
        orchestratorClient.getProject(projectId),
        orchestratorClient.getTimeline(projectId),
      ]);
      setProject(projectResponse.project);
      setEvents(timelineResponse.events);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load project status.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const changeMode = async (mode: ProjectAutonomyMode) => {
    if (!project || project.autonomyMode === mode) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await orchestratorClient.updateAutonomy(project.id, mode, project.revision);
      setProject(response.project);
      setMessage('Project autonomy mode updated.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update project autonomy.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !project) return <div className="mevo-orchestrator-card"><div className="mevo-orchestrator-loading">Loading project status…</div></div>;

  return (
    <section className="mevo-orchestrator-card" aria-labelledby="mevo-project-status-title">
      <div className="mevo-orchestrator-status-top">
        {onBack && <button type="button" className="mevo-orchestrator-back" onClick={onBack}><ArrowLeft size={15} /> All projects</button>}
        <button type="button" className="mevo-orchestrator-icon-button" onClick={() => void refresh()} aria-label="Refresh project status" disabled={loading}>
          <RefreshCw size={15} />
        </button>
      </div>
      {error && <div className="mevo-orchestrator-errors" role="alert">{error}</div>}
      {project && (
        <>
          <div className="mevo-orchestrator-eyebrow">CENTRAL PROJECT CONTROL</div>
          <h2 id="mevo-project-status-title">{project.name}</h2>
          <p className="mevo-orchestrator-subtitle">{project.description}</p>
          <div className="mevo-orchestrator-status-grid">
            <div><small>Project status</small><strong><Activity size={14} /> {stateLabel[project.workflowState] || project.workflowState}</strong></div>
            <div><small>Current terminal</small><strong>{project.currentTerminal.replace('-', ' ')}</strong></div>
            <div><small>Current version</small><strong>{project.currentVersionId}</strong></div>
          </div>

          {project.onboardingState === 'assessment-required' && (
            <div className="mevo-orchestrator-notice">
              <Clock3 size={16} />
              Existing project assessment is required before modifications or terminal handoffs can proceed.
            </div>
          )}

          <div className="mevo-orchestrator-autonomy">
            <div><strong>Project autonomy</strong><small>This setting follows the project across all terminals.</small></div>
            <div className="mevo-orchestrator-mode-switch">
              <button type="button" disabled={busy} aria-pressed={project.autonomyMode === 'full-auto'} className={project.autonomyMode === 'full-auto' ? 'is-selected' : ''} onClick={() => void changeMode('full-auto')}>Full AI</button>
              <button type="button" disabled={busy} aria-pressed={project.autonomyMode === 'approval-required'} className={project.autonomyMode === 'approval-required' ? 'is-selected' : ''} onClick={() => void changeMode('approval-required')}>Approval</button>
            </div>
          </div>
          {message && <div className="mevo-orchestrator-success"><CheckCircle2 size={15} /> {message}</div>}

          <div className="mevo-orchestrator-timeline">
            <div className="mevo-orchestrator-section-heading"><span>Project activity</span><small>{events.length} events</small></div>
            {events.length === 0 ? (
              <p className="mevo-orchestrator-empty">No project activity has been recorded yet.</p>
            ) : events.map((event) => (
              <div className="mevo-orchestrator-event" key={event.id}>
                <span className={'mevo-orchestrator-event-dot is-' + event.status} />
                <div><strong>{eventLabel(event)}</strong><small>{new Date(event.createdAt).toLocaleString()}</small></div>
                <span className="mevo-orchestrator-event-state">{event.status}</span>
              </div>
            ))}
          </div>
          <div className="mevo-orchestrator-footnote"><ShieldCheck size={14} /> Changes and handoffs are version-bound and recorded in the project history.</div>
        </>
      )}
    </section>
  );
}
