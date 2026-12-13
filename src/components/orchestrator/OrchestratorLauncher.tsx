import { useCallback, useEffect, useState } from 'react';
import { Bot, ChevronRight, FolderOpen, Plus, Sparkles, X } from 'lucide-react';
import type { MevoProjectRecord, TerminalId } from '../../orchestrator/types';
import { orchestratorClient } from '../../orchestrator/orchestratorClient';
import { ProjectSetupFlow } from './ProjectSetupFlow';
import { ProjectStatusPanel } from './ProjectStatusPanel';
import './orchestrator.css';

interface OrchestratorLauncherProps {
  initialTerminal: TerminalId;
  compact?: boolean;
}

export function OrchestratorLauncher({ initialTerminal, compact = false }: OrchestratorLauncherProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'projects' | 'setup' | 'status'>('projects');
  const [projects, setProjects] = useState<MevoProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await orchestratorClient.listProjects();
      setProjects(response.projects);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load MEVO projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && view === 'projects') void refreshProjects();
  }, [open, view, refreshProjects]);

  const handleCreated = (project: MevoProjectRecord) => {
    setSelectedProjectId(project.id);
    setView('status');
    setProjects((current) => [project, ...current]);
  };

  return (
    <>
      <button type="button" className={'mevo-orchestrator-launcher' + (compact ? ' is-compact' : '')} onClick={() => { setOpen(true); setView('projects'); }}>
        <span className="mevo-orchestrator-launcher-icon"><Sparkles size={15} /></span>
        <span>{compact ? 'AI Projects' : 'MEVO AI Orchestrator'}</span>
      </button>

      {open && (
        <div className="mevo-orchestrator-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="mevo-orchestrator-dialog" role="dialog" aria-modal="true" aria-labelledby="mevo-orchestrator-dialog-title">
            <header className="mevo-orchestrator-dialog-header">
              <div className="mevo-orchestrator-dialog-brand">
                <span className="mevo-orchestrator-dialog-mark"><Bot size={19} /></span>
                <div><div className="mevo-orchestrator-eyebrow">ONE PROJECT · EVERY TERMINAL</div><h2 id="mevo-orchestrator-dialog-title">MEVO AI Orchestrator</h2></div>
              </div>
              <button type="button" className="mevo-orchestrator-icon-button" onClick={() => setOpen(false)} aria-label="Close orchestrator"><X size={17} /></button>
            </header>

            {view === 'projects' && (
              <div className="mevo-orchestrator-dialog-body">
                <div className="mevo-orchestrator-project-heading">
                  <div><h3>Your projects</h3><p>Start here or continue a project already managed by MEVO.</p></div>
                  <button type="button" className="mevo-orchestrator-button is-primary" onClick={() => setView('setup')}><Plus size={15} /> New project</button>
                </div>
                {error && <div className="mevo-orchestrator-errors" role="alert">{error}</div>}
                {loading ? <div className="mevo-orchestrator-loading">Loading projects…</div> : projects.length === 0 ? (
                  <div className="mevo-orchestrator-empty-state"><FolderOpen size={25} /><strong>No managed projects yet</strong><span>Create a project here, or start from another MEVO terminal.</span></div>
                ) : (
                  <div className="mevo-orchestrator-project-list">
                    {projects.map((project) => (
                      <button type="button" className="mevo-orchestrator-project-row" key={project.id} onClick={() => { setSelectedProjectId(project.id); setView('status'); }}>
                        <span><strong>{project.name}</strong><small>{project.projectType.replace('-', ' ')} · {project.startTerminal.replace('-', ' ')}</small></span>
                        <span className="mevo-orchestrator-project-meta">{project.workflowState.replace('-', ' ')} <ChevronRight size={15} /></span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {view === 'setup' && <div className="mevo-orchestrator-dialog-body"><ProjectSetupFlow initialTerminal={initialTerminal} onCreated={handleCreated} onCancel={() => setView('projects')} /></div>}
            {view === 'status' && selectedProjectId && <div className="mevo-orchestrator-dialog-body"><ProjectStatusPanel projectId={selectedProjectId} onBack={() => setView('projects')} /></div>}
          </section>
        </div>
      )}
    </>
  );
}
