import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FolderGit2,
  GitBranch,
  Layers,
  LayoutGrid,
  Maximize2,
  PanelRight,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  AiProposal,
  ProjectKind,
  QuantLabExportPackage,
  SourceFileRecord,
  StrategyLabProject,
  StrategySpecification,
  ValidationReport,
  VisualGraphState,
} from '../../strategyLab/types';
import { createStarterProjectData } from '../../strategyLab/defaults';
import { specToVisualGraph, visualGraphToSpec } from '../../strategyLab/graphSync';
import { generateMql5FromSpec } from '../../strategyLab/mql5Generator';
import { validateProject } from '../../strategyLab/validationEngine';
import { buildQuantLabExportPackage } from '../../strategyLab/quantLabPackage';
import {
  getPrimaryMql5File,
  isMql5SourceInSync,
  markMql5SourceManualEdit,
  syncGeneratedMql5Source,
} from '../../strategyLab/sourceSync';
import { getCentralSessionToken } from '../../utils/centralSession';
import { CentralUser } from '../../context/AuthContext';
import { strategyLabApi } from './strategyLabClient';
import { VisualBuilderCanvas } from './VisualBuilderCanvas';
import { EaBuilderPanel } from './EaBuilderPanel';
import { IndicatorBuilderPanel } from './IndicatorBuilderPanel';
import { CodeEditorPanel } from './CodeEditorPanel';
import { AiStudioPanel } from './AiStudioPanel';
import { ValidationAndExportDrawer } from './ValidationAndExportDrawer';

type WorkspaceTab = 'visual' | 'ea' | 'indicator' | 'code' | 'ai';

interface StrategyLabWorkspaceProps {
  sessionUser: CentralUser;
}

export function StrategyLabWorkspace({ sessionUser }: StrategyLabWorkspaceProps) {
  const { projectId: urlProjectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();

  // Project List & Selection
  const [projects, setProjects] = useState<StrategyLabProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(urlProjectId || null);
  const [currentProject, setCurrentProject] = useState<StrategyLabProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'unsaved' | 'saving' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('visual');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exportPackage, setExportPackage] = useState<QuantLabExportPackage | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPromptPreset, setAiPromptPreset] = useState<{ key: string; prompt: string } | null>(null);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectType, setNewProjectType] = useState<ProjectKind>('expert-advisor');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const token = getCentralSessionToken() || undefined;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const handleSelectAiTemplate = useCallback((templateId: string, prompt: string) => {
    setAiPromptPreset({ key: `${templateId}-${Date.now()}`, prompt });
    setActiveTab('ai');
    showToast('Template loaded into AI Engineering Studio. Review the prompt before generating.');
  }, [showToast]);

  // Compute live validation report whenever currentProject changes
  const validationReport = useMemo<ValidationReport>(() => {
    if (!currentProject) {
      return {
        checkedAt: new Date().toISOString(),
        specHash: '',
        specification: { valid: true, issues: [] },
        logical: { valid: true, issues: [] },
        staticCode: { valid: true, issues: [], specSourceInSync: true },
        compiler: { connected: false, status: 'not_executed', message: 'Not connected' },
        runtimeSimulation: { status: 'deferred_to_quant_lab', message: 'Quant Lab deferred' },
      };
    }
    return validateProject(currentProject);
  }, [currentProject]);

  const allIssues = useMemo(() => {
    return [
      ...validationReport.specification.issues,
      ...validationReport.logical.issues,
      ...validationReport.staticCode.issues,
    ];
  }, [validationReport]);

  const isSpecValid = useMemo(() => {
    return (
      validationReport.specification.valid &&
      validationReport.logical.valid &&
      validationReport.staticCode.valid
    );
  }, [validationReport]);

  const errorCount = useMemo(() => {
    return allIssues.filter((i) => i.severity === 'error').length;
  }, [allIssues]);

  // Load project list on initial mount
  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await strategyLabApi.listProjects(token || '');
      let list = resp.projects || [];
      if (list.length === 0) {
        // Create initial starter project for the user
        const initial = await strategyLabApi.createProject(token || '', {
          name: 'MEVO Alpha Trend EA',
          projectType: 'expert-advisor',
          description: 'Institutional trend-following and RSI mean-reversion expert advisor',
        });
        list = [initial.project];
      }
      setProjects(list);

      const targetId = urlProjectId || list[0]?.id;
      const found = list.find((p) => p.id === targetId) || list[0] || null;
      setCurrentProject(found);
      setCurrentProjectId(found ? found.id : null);
      if (found && (!urlProjectId || urlProjectId !== found.id)) {
        navigate(`/strategy-lab/${found.id}`, { replace: true });
      }
    } catch {
      // Fallback local memory project if offline. Do not report these changes as server-saved.
      setSaveState('error');
      setSaveError('The Strategy Lab service is unavailable. This starter project is currently local-only.');
      const fallbackProject = createStarterProjectData({
        id: 'proj-local-starter',
        ownerId: sessionUser.id,
        name: 'MEVO Alpha Trend EA (Local)',
        projectType: 'expert-advisor',
        mql5Generator: generateMql5FromSpec,
      });
      setProjects([fallbackProject]);
      setCurrentProject(fallbackProject);
      setCurrentProjectId(fallbackProject.id);
    } finally {
      setLoading(false);
    }
  }, [token, urlProjectId, navigate, sessionUser.id]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  // Save changes to the backend with debouncing and truthful persistence status.
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveRevisionRef = useRef(0);
  const pendingSaveRef = useRef<StrategyLabProject | null>(null);
  const localProjectServerIdRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  // Make a locally-created offline starter project eligible for the Retry action.
  useEffect(() => {
    if (currentProject?.id.startsWith('proj-local-') && saveState === 'error') {
      pendingSaveRef.current = currentProject;
    }
  }, [currentProject, saveState]);

  const persistProject = useCallback(
    async (project: StrategyLabProject, revision: number) => {
      setSaving(true);
      setSaveState('saving');
      setSaveError(null);

      const request = saveQueueRef.current.then(
        () =>
          strategyLabApi.updateProject(token || '', project.id, {
            name: project.name,
            description: project.description,
            spec: project.spec,
            visualGraph: project.visualGraph,
            files: project.files,
          }),
        () =>
          strategyLabApi.updateProject(token || '', project.id, {
            name: project.name,
            description: project.description,
            spec: project.spec,
            visualGraph: project.visualGraph,
            files: project.files,
          })
      );
      saveQueueRef.current = request.then(
        () => undefined,
        () => undefined
      );

      try {
        await request;
        if (saveRevisionRef.current === revision) {
          pendingSaveRef.current = null;
          setSaveState('saved');
        }
      } catch (error) {
        if (saveRevisionRef.current === revision) {
          setSaveState('error');
          setSaveError(
            error instanceof Error ? error.message : 'The project could not be saved.'
          );
        }
        throw error;
      } finally {
        setSaving(false);
      }
    },
    [token]
  );

  const queueSave = useCallback(
    (updated: StrategyLabProject) => {
      setCurrentProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      pendingSaveRef.current = updated;
      const revision = ++saveRevisionRef.current;
      setSaveState('unsaved');
      setSaveError(null);

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(() => {
        void persistProject(updated, revision).catch(() => undefined);
      }, 700);
    },
    [persistProject]
  );

  const handleRetrySave = useCallback(async () => {
    const pendingProject = pendingSaveRef.current;
    if (!pendingProject) {
      await loadProjects();
      return;
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    // A local fallback project has no server ID yet. Create its server record
    // once, then retry updates against that same record if a subsequent write fails.
    if (pendingProject.id.startsWith('proj-local-')) {
      setSaving(true);
      setSaveState('saving');
      setSaveError(null);
      try {
        if (!localProjectServerIdRef.current) {
          const created = await strategyLabApi.createProject(token || '', {
            name: pendingProject.name,
            projectType: pendingProject.projectType,
            description: pendingProject.description,
          });
          localProjectServerIdRef.current = created.project.id;
        }

        const serverProjectId = localProjectServerIdRef.current;
        const serverSpec = { ...pendingProject.spec, id: serverProjectId };
        const response = await strategyLabApi.updateProject(token || '', serverProjectId, {
          name: pendingProject.name,
          description: pendingProject.description,
          spec: serverSpec,
          visualGraph: pendingProject.visualGraph,
          files: pendingProject.files,
        });
        const savedProject = response.project;

        pendingSaveRef.current = null;
        localProjectServerIdRef.current = null;
        setCurrentProject(savedProject);
        setCurrentProjectId(savedProject.id);
        setProjects((prev) => [
          savedProject,
          ...prev.filter((project) => project.id !== pendingProject.id),
        ]);
        setSaveState('saved');
        setSaveError(null);
        navigate(`/strategy-lab/${savedProject.id}`);
        showToast('Local project saved to your Strategy Lab workspace.');
      } catch (error) {
        setSaveState('error');
        setSaveError(
          error instanceof Error ? error.message : 'The local project could not be uploaded.'
        );
        showToast('Save failed. Your local changes have been retained.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const revision = ++saveRevisionRef.current;
    try {
      await persistProject(pendingProject, revision);
      showToast('Project saved successfully.');
    } catch {
      showToast('Save failed. Your local changes have been retained.');
    }
  }, [loadProjects, navigate, persistProject, showToast, token]);

  useEffect(
    () => () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      // Flush the latest debounced project write when the workspace is unmounted
      // (for example, when navigating to another MEVO QUANT application).
      const pendingProject = pendingSaveRef.current;
      if (pendingProject && !pendingProject.id.startsWith('proj-local-')) {
        const writePendingProject = () =>
          strategyLabApi.updateProject(token || '', pendingProject.id, {
            name: pendingProject.name,
            description: pendingProject.description,
            spec: pendingProject.spec,
            visualGraph: pendingProject.visualGraph,
            files: pendingProject.files,
          });
        const request = saveQueueRef.current.then(
          writePendingProject,
          writePendingProject
        );
        saveQueueRef.current = request.then(
          () => undefined,
          () => undefined
        );
        void request.catch(() => undefined);
      }
    },
    [token]
  );

  useEffect(() => {
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      if (saveState === 'unsaved' || saveState === 'saving' || saveState === 'error') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [saveState]);

  // Switch active project
  const handleSelectProject = (projId: string) => {
    const selected = projects.find((p) => p.id === projId);
    if (!selected) return;
    setCurrentProjectId(selected.id);
    setCurrentProject(selected);
    navigate(`/strategy-lab/${selected.id}`);
  };

  // Create new project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.createProject(token || '', {
        name: newProjectName.trim(),
        projectType: newProjectType,
        description: newProjectDesc.trim() || undefined,
      });
      const created = resp.project;
      setProjects((prev) => [created, ...prev]);
      setCurrentProject(created);
      setCurrentProjectId(created.id);
      setShowNewProjectModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      navigate(`/strategy-lab/${created.id}`);
      showToast(`Project "${created.name}" created successfully.`);
    } catch {
      showToast('Failed to create project on server.');
    } finally {
      setSaving(false);
    }
  };

  // Duplicate project
  const handleDuplicateProject = async () => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.duplicateProject(token || '', currentProject.id);
      const duplicated = resp.project;
      setProjects((prev) => [duplicated, ...prev]);
      setCurrentProject(duplicated);
      setCurrentProjectId(duplicated.id);
      navigate(`/strategy-lab/${duplicated.id}`);
      showToast(`Duplicated project as "${duplicated.name}".`);
    } catch {
      showToast('Failed to duplicate project.');
    } finally {
      setSaving(false);
    }
  };

  // Delete project
  const handleDeleteProject = async () => {
    if (!currentProject) return;
    if (projects.length <= 1) {
      showToast('Cannot delete the last remaining project in your workspace.');
      return;
    }
    const confirmDelete = window.confirm(
      `Are you sure you want to delete project "${currentProject.name}"?`
    );
    if (!confirmDelete) return;

    try {
      setSaving(true);
      await strategyLabApi.deleteProject(token || '', currentProject.id);
      const remaining = projects.filter((p) => p.id !== currentProject.id);
      setProjects(remaining);
      const next = remaining[0];
      setCurrentProject(next);
      setCurrentProjectId(next.id);
      navigate(`/strategy-lab/${next.id}`);
      showToast('Project deleted.');
    } catch {
      showToast('Failed to delete project.');
    } finally {
      setSaving(false);
    }
  };

  // Synchronize when visual graph changes
  const handleGraphChange = (nextGraph: VisualGraphState) => {
    if (!currentProject) return;
    const nextSpec = visualGraphToSpec(currentProject.spec, nextGraph);
    const mql5Code = generateMql5FromSpec(nextSpec);
    const sourceSync = syncGeneratedMql5Source(
      nextSpec,
      currentProject.files,
      mql5Code
    );

    const updated: StrategyLabProject = {
      ...currentProject,
      visualGraph: nextGraph,
      spec: sourceSync.spec,
      files: sourceSync.files,
      updatedAt: new Date().toISOString(),
    };
    queueSave(updated);
  };

  // Synchronize when EA or Indicator panel updates the spec
  const handleSpecChange = (nextSpec: StrategySpecification) => {
    if (!currentProject) return;
    const nextGraph = specToVisualGraph(nextSpec);
    const mql5Code = generateMql5FromSpec(nextSpec);
    const sourceSync = syncGeneratedMql5Source(
      nextSpec,
      currentProject.files,
      mql5Code
    );

    const updated: StrategyLabProject = {
      ...currentProject,
      spec: sourceSync.spec,
      visualGraph: nextGraph,
      files: sourceSync.files,
      updatedAt: new Date().toISOString(),
    };
    queueSave(updated);
  };

  // Manual code editor changes
  const handleFileContentChange = (path: string, nextContent: string) => {
    if (!currentProject) return;
    const manualEdit = markMql5SourceManualEdit(
      currentProject.spec,
      currentProject.files,
      path,
      nextContent
    );
    const updated: StrategyLabProject = {
      ...currentProject,
      spec: manualEdit.spec,
      files: manualEdit.files,
      updatedAt: new Date().toISOString(),
    };
    queueSave(updated);
  };

  // Regenerate MQL5 code from current spec
  const handleRegenerateMql5 = () => {
    if (!currentProject) return;
    const primaryFile = getPrimaryMql5File(currentProject.files);
    if (!primaryFile) {
      showToast('This project does not contain an MQL5 source file yet.');
      return;
    }

    if (
      primaryFile.manualOverride &&
      !window.confirm(
        'This will replace your manual MQL5 edits with newly generated source. Continue?'
      )
    ) {
      return;
    }

    const mql5Code = generateMql5FromSpec(currentProject.spec);
    const sourceSync = syncGeneratedMql5Source(
      currentProject.spec,
      currentProject.files,
      mql5Code,
      new Date().toISOString(),
      true
    );
    queueSave({
      ...currentProject,
      spec: sourceSync.spec,
      files: sourceSync.files,
      updatedAt: new Date().toISOString(),
    });
    showToast('MQL5 source regenerated from the current Strategy Specification.');
  };

  // Version management
  const handleSaveVersion = async (label: string) => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.saveVersion(token || '', currentProject.id, label);
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      showToast(`Snapshot version saved: "${label}"`);
    } catch {
      showToast('Failed to save version.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.restoreVersion(token || '', currentProject.id, versionId);
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      showToast('Version restored.');
    } catch {
      showToast('Failed to restore version.');
    } finally {
      setSaving(false);
    }
  };

  // Export to Quant Lab
  const handlePrepareQuantLabExport = async () => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.exportQuantLab(token || '', currentProject.id);
      setExportPackage(resp.exportPackage);
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      setDrawerOpen(true);
      showToast('Built Quant Lab deployment package.');
    } catch {
      // Local fallback
      const pkg = buildQuantLabExportPackage(currentProject);
      setExportPackage(pkg);
      setDrawerOpen(true);
      showToast('Quant Lab package ready.');
    } finally {
      setSaving(false);
    }
  };

  // AI Prompt submission
  const handleSubmitAiPrompt = async (mode: 'build-with-ai' | 'build-together', promptText: string) => {
    if (!currentProject) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await strategyLabApi.runAiBuild(token || '', currentProject.id, {
        mode,
        prompt: promptText,
      });
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      showToast('AI Engineering proposal generated.');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI service request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptAiProposal = async (proposalId: string) => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.acceptAiProposal(token || '', currentProject.id, proposalId);
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      showToast('AI proposal applied to strategy.');
    } catch {
      showToast('Failed to accept AI proposal.');
    } finally {
      setSaving(false);
    }
  };

  const handleRejectAiProposal = async (proposalId: string) => {
    if (!currentProject) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.rejectAiProposal(token || '', currentProject.id, proposalId);
      setCurrentProject(resp.project);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      showToast('AI proposal rejected.');
    } catch {
      showToast('Failed to reject proposal.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !currentProject) {
    return (
      <div className="min-h-screen bg-[#0B0814] text-slate-200 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1C1433] border border-[#8755E8]/40 text-[#55D8F2] text-xs font-mono">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>INITIALIZING STRATEGY LAB WORKSPACE</span>
          </div>
          <h2 className="font-display text-xl font-bold text-white">Loading Strategy Engineering Studio...</h2>
          <p className="text-xs text-white/60">Connecting visual graph compiler and MQL5 engine</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07040F] text-slate-100 flex flex-col overflow-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#1C1433] border border-[#8755E8] text-white text-xs shadow-2xl animate-fade-in">
          <Sparkles className="w-4 h-4 text-[#55D8F2]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Workspace Header Bar */}
      <header className="h-16 px-4 border-b border-[#2D1F4B] bg-[#0E091B] flex items-center justify-between gap-4 shrink-0">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to the main MEVO website"
            title="Back to the main MEVO website"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#49356B] bg-[#1A1428] px-3 py-2 text-xs font-semibold text-white/85 transition-colors hover:border-[#8755E8] hover:bg-[#241A38] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AD78FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Back to Website</span>
            <span className="sm:hidden">Website</span>
          </button>
          <div className="h-8 w-px shrink-0 bg-[#2D1F4B]" aria-hidden="true" />
          <div className="flex min-w-0 items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8755E8] to-[#55D8F2] flex items-center justify-center text-white font-bold text-sm shadow-md">
              SL
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-white tracking-wide">
                  MEVO STRATEGY LAB
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1C1433] text-[#55D8F2] border border-[#55D8F2]/30">
                  Trading System IDE
                </span>
                {sessionUser.role === 'admin' && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 text-[#35D6A0] border border-emerald-500/40">
                    ADMIN ACTIVE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/60">
                <span>{sessionUser.email}</span>
                <span>•</span>
                <span
                  className={`font-mono text-[10px] ${saveState === 'error' ? 'text-rose-300' : saveState === 'saved' ? 'text-emerald-300/70' : 'text-white/50'}`}
                  title={saveError ?? 'Project persistence status'}
                  role="status"
                  aria-live="polite"
                >
                  {saveState === 'saving'
                    ? 'Saving changes...'
                    : saveState === 'unsaved'
                      ? 'Unsaved changes'
                      : saveState === 'error'
                        ? 'Save failed'
                        : saving
                          ? 'Working...'
                          : 'All project changes saved'}
                </span>
                {saveState === 'error' && (
                  <button
                    type="button"
                    onClick={() => void handleRetrySave()}
                    className="text-[10px] font-semibold text-[#55D8F2] hover:text-white underline underline-offset-2"
                    title={saveError ?? 'Retry project save'}
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-[#2D1F4B] mx-2 hidden md:block" />

          {/* Project Selector */}
          <div className="flex items-center gap-2">
            <select
              value={currentProject.id}
              onChange={(e) => handleSelectProject(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg bg-[#160F2B] border border-[#352252] text-white font-medium focus:outline-none focus:border-[#8755E8]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.projectType.toUpperCase()} · v{p.currentVersionNumber})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowNewProjectModal(true)}
              className="p-1.5 rounded-lg bg-[#1C1433] hover:bg-[#2D1F4B] border border-[#352252] text-white/80 hover:text-white transition-colors"
              title="Create New Project"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleDuplicateProject}
              className="p-1.5 rounded-lg bg-[#1C1433] hover:bg-[#2D1F4B] border border-[#352252] text-white/80 hover:text-white transition-colors"
              title="Duplicate Project"
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleDeleteProject}
              className="p-1.5 rounded-lg bg-[#1C1433] hover:bg-rose-950/60 border border-[#352252] hover:border-rose-500/50 text-white/60 hover:text-rose-300 transition-colors"
              title="Delete Project"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center gap-2.5">
          {/* Validation Status Indicator */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isSpecValid
                ? 'bg-emerald-950/40 border-emerald-500/40 text-[#35D6A0] hover:bg-emerald-950/70'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-950/70'
            }`}
          >
            {isSpecValid ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Activity className="w-3.5 h-3.5" />
            )}
            <span>
              {isSpecValid
                ? 'Valid Specification'
                : `${errorCount} Error${errorCount === 1 ? '' : 's'}`}
            </span>
          </button>

          {/* Export to Quant Lab Button */}
          <button
            type="button"
            onClick={handlePrepareQuantLabExport}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#8755E8] to-[#55D8F2] text-white hover:opacity-95 shadow-lg shadow-[#8755E8]/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export to Quant Lab</span>
          </button>

          {/* Drawer Toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="p-2 rounded-lg bg-[#1C1433] hover:bg-[#2D1F4B] border border-[#352252] text-white/80 hover:text-white transition-colors"
            title="Toggle Validation & Export Drawer"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Navigation Tabs */}
      <div className="h-11 px-4 bg-[#0A0713] border-b border-[#2D1F4B] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'visual'
                ? 'bg-[#8755E8] text-white shadow-md'
                : 'text-white/70 hover:text-white hover:bg-[#1C1433]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Visual Strategy Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ea')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'ea'
                ? 'bg-[#8755E8] text-white shadow-md'
                : 'text-white/70 hover:text-white hover:bg-[#1C1433]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>EA Architecture</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('indicator')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'indicator'
                ? 'bg-[#8755E8] text-white shadow-md'
                : 'text-white/70 hover:text-white hover:bg-[#1C1433]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Indicator Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'code'
                ? 'bg-[#8755E8] text-white shadow-md'
                : 'text-white/70 hover:text-white hover:bg-[#1C1433]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>MQL5 Source Editor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'ai'
                ? 'bg-[#8755E8] text-white shadow-md'
                : 'text-white/70 hover:text-white hover:bg-[#1C1433]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Development Studio</span>
            {currentProject.aiProposals.filter((p) => p.status === 'pending').length > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#55D8F2]" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-white/50">
          <span>Target: MetaTrader 5</span>
          <span>•</span>
          <span>Language: MQL5</span>
        </div>
      </div>

      {/* Main Content Workspace Body */}
      <div className="flex-1 relative overflow-hidden flex">
        <main className="flex-1 h-full overflow-hidden relative">
          {activeTab === 'visual' && (
            <div className="w-full h-full">
              <VisualBuilderCanvas
                graph={currentProject.visualGraph}
                issues={allIssues}
                onGraphChange={handleGraphChange}
                onSelectAiTemplate={handleSelectAiTemplate}
              />
            </div>
          )}

          {activeTab === 'ea' && (
            <div className="w-full h-full overflow-y-auto p-6 max-w-5xl mx-auto">
              <EaBuilderPanel spec={currentProject.spec} onSpecChange={handleSpecChange} />
            </div>
          )}

          {activeTab === 'indicator' && (
            <div className="w-full h-full overflow-y-auto p-6 max-w-5xl mx-auto">
              <IndicatorBuilderPanel
                spec={currentProject.spec}
                onSpecChange={handleSpecChange}
              />
            </div>
          )}

          {activeTab === 'code' && (
            <div className="w-full h-full">
              <CodeEditorPanel
                projectName={currentProject.name}
                files={currentProject.files}
                issues={allIssues}
                specSourceInSync={isMql5SourceInSync(currentProject.spec, currentProject.files)}
                onFileContentChange={handleFileContentChange}
                onRegenerateMql5={handleRegenerateMql5}
              />
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="w-full h-full p-6 max-w-5xl mx-auto">
              <AiStudioPanel
                proposals={currentProject.aiProposals}
                loading={aiLoading}
                errorMessage={aiError}
                onSubmitPrompt={handleSubmitAiPrompt}
                onAcceptProposal={handleAcceptAiProposal}
                onRejectProposal={handleRejectAiProposal}
                initialPrompt={aiPromptPreset?.prompt}
                initialPromptKey={aiPromptPreset?.key}
              />
            </div>
          )}
        </main>

        {/* Validation and Export Drawer */}
        {drawerOpen && (
          <aside className="absolute right-0 top-0 z-30 flex h-full w-[min(430px,calc(100vw-1rem))] shrink-0 flex-col border-l border-[#2D1F4B] bg-[#0E091B] shadow-2xl lg:relative lg:z-20">
            <div className="flex items-center justify-between border-b border-[#2D1F4B] bg-[#100B1D] px-4 py-3">
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold text-white">Build &amp; Export</div>
                <div className="mt-0.5 text-[10px] text-white/40">Validation · Versions · Quant Lab</div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#352252] bg-[#1B1330] px-2.5 py-1.5 text-[11px] font-medium text-white/65 transition-colors hover:border-[#8755E8] hover:text-white"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <ValidationAndExportDrawer
                project={currentProject}
                report={validationReport}
                exportPackage={exportPackage}
                busy={saving}
                onSaveVersion={handleSaveVersion}
                onRestoreVersion={handleRestoreVersion}
                onPrepareQuantLabExport={handlePrepareQuantLabExport}
              />
            </div>
          </aside>
        )}
      </div>

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#130E22] border border-[#2D1F4B] p-6 shadow-2xl text-white">
            <h3 className="font-display text-lg font-bold">Create New Strategy Lab Project</h3>
            <p className="mt-1 text-xs text-white/60">
              Select project architecture. MQL5 files and visual nodes will be configured automatically.
            </p>

            <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/80 mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Gold Scalper Pro"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:outline-none focus:border-[#8755E8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/80 mb-1">Project Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewProjectType('expert-advisor')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'expert-advisor'
                        ? 'bg-[#8755E8] border-[#AD78FF] text-white font-semibold'
                        : 'bg-[#0B0814] border-[#352252] text-white/70 hover:text-white'
                    }`}
                  >
                    Expert Advisor
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProjectType('strategy')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'strategy'
                        ? 'bg-[#8755E8] border-[#AD78FF] text-white font-semibold'
                        : 'bg-[#0B0814] border-[#352252] text-white/70 hover:text-white'
                    }`}
                  >
                    Strategy Spec
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProjectType('indicator')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'indicator'
                        ? 'bg-[#8755E8] border-[#AD78FF] text-white font-semibold'
                        : 'bg-[#0B0814] border-[#352252] text-white/70 hover:text-white'
                    }`}
                  >
                    Indicator
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/80 mb-1">Description (Optional)</label>
                <textarea
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Trading logic, target symbols, and risk parameters..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:outline-none focus:border-[#8755E8]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="px-4 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newProjectName.trim() || saving}
                  className="px-4 py-2 text-xs rounded-lg bg-gradient-to-r from-[#8755E8] to-[#55D8F2] text-white font-medium hover:opacity-95 disabled:opacity-50"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
