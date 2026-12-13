import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Bot, ShieldCheck } from 'lucide-react';
import type { MevoProjectRecord, ProjectType, TerminalId } from '../../orchestrator/types';
import type { ProjectAutonomyMode } from '../../orchestrator/types';
import { buildProjectSetupPayload, validateProjectSetupDraft, type ProjectSetupDraft } from '../../orchestrator/projectSetup';
import { orchestratorClient } from '../../orchestrator/orchestratorClient';

interface ProjectSetupFlowProps {
  initialTerminal: TerminalId;
  onCreated: (project: MevoProjectRecord) => void;
  onCancel?: () => void;
}

export function ProjectSetupFlow({ initialTerminal, onCreated, onCancel }: ProjectSetupFlowProps) {
  const [draft, setDraft] = useState<ProjectSetupDraft>({
    name: '',
    description: '',
    projectType: 'strategy',
    autonomyMode: '',
    existingProject: false,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');

  const update = <K extends keyof ProjectSetupDraft>(key: K, value: ProjectSetupDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors([]);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateProjectSetupDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setSubmitting(true);
    setRequestError('');
    try {
      const response = await orchestratorClient.createProject(buildProjectSetupPayload(draft, initialTerminal));
      onCreated(response.project);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'The project could not be created.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mevo-orchestrator-card" aria-labelledby="mevo-project-setup-title">
      <div className="mevo-orchestrator-eyebrow">NEW PROJECT · {initialTerminal.replace('-', ' ').toUpperCase()}</div>
      <h2 id="mevo-project-setup-title">Set up your MEVO project</h2>
      <p className="mevo-orchestrator-subtitle">
        One central orchestrator will manage this project across every connected terminal.
      </p>

      <form onSubmit={submit} className="mevo-orchestrator-form">
        <label className="mevo-orchestrator-field">
          <span>Project name</span>
          <input value={draft.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Gold trend strategy" maxLength={100} />
        </label>

        <label className="mevo-orchestrator-field">
          <span>Project type</span>
          <select value={draft.projectType} onChange={(event) => update('projectType', event.target.value as ProjectType)}>
            <option value="strategy">Trading strategy</option>
            <option value="expert-advisor">Expert Advisor</option>
            <option value="indicator">Indicator</option>
            <option value="other">Other research project</option>
          </select>
        </label>

        <label className="mevo-orchestrator-field">
          <span>Project requirements</span>
          <textarea value={draft.description} onChange={(event) => update('description', event.target.value)} placeholder="Describe what you want to build, how it should behave, and what it must support." rows={3} maxLength={5000} />
        </label>

        <div className="mevo-orchestrator-field">
          <span>Choose the AI autonomy mode for this project</span>
          <div className="mevo-orchestrator-mode-grid">
            <button type="button" className={'mevo-orchestrator-mode' + (draft.autonomyMode === 'full-auto' ? ' is-selected' : '')} aria-pressed={draft.autonomyMode === 'full-auto'} onClick={() => update('autonomyMode', 'full-auto' as ProjectAutonomyMode)}>
              <Bot size={18} />
              <strong>Full AI Autonomy</strong>
              <small>AI manages permitted development and research steps independently, with version history preserved.</small>
            </button>
            <button type="button" className={'mevo-orchestrator-mode' + (draft.autonomyMode === 'approval-required' ? ' is-selected' : '')} aria-pressed={draft.autonomyMode === 'approval-required'} onClick={() => update('autonomyMode', 'approval-required' as ProjectAutonomyMode)}>
              <ShieldCheck size={18} />
              <strong>Approval Mode</strong>
              <small>AI handles routine work and pauses for your approval on material changes and decisions.</small>
            </button>
          </div>
        </div>

        <label className="mevo-orchestrator-existing">
          <input type="checkbox" checked={draft.existingProject} onChange={(event) => update('existingProject', event.target.checked)} />
          <span>
            <strong>This is an existing or semi-finished project</strong>
            <small>The orchestrator must assess its current state before allowing modifications.</small>
          </span>
        </label>

        {draft.existingProject && (
          <div className="mevo-orchestrator-notice">
            <AlertCircle size={16} />
            Assessment-first protection will be enabled. Your selected autonomy mode remains in effect after assessment.
          </div>
        )}

        {errors.length > 0 && (
          <div className="mevo-orchestrator-errors" role="alert">
            {errors.map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
        {requestError && <div className="mevo-orchestrator-errors" role="alert">{requestError}</div>}

        <div className="mevo-orchestrator-form-actions">
          {onCancel && <button type="button" className="mevo-orchestrator-button is-secondary" onClick={onCancel}>Cancel</button>}
          <button type="submit" className="mevo-orchestrator-button is-primary" disabled={submitting}>
            {submitting ? 'Creating project…' : 'Create managed project'} <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </section>
  );
}
