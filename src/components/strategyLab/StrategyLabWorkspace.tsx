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
  Upload,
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
import { computeSpecHash } from '../../strategyLab/schema';
import { buildQuantLabExportPackage } from '../../strategyLab/quantLabPackage';
import { buildStrategyProjectFile, MAX_STRATEGY_PROJECT_FILE_BYTES, parseStrategyProjectFile } from '../../strategyLab/projectFile';
import { clearStrategyProjectRecoveryDraft, readStrategyProjectRecoveryDraft, saveStrategyProjectRecoveryDraft, StrategyProjectRecoveryDraft } from '../../strategyLab/projectRecovery';

import {
  getMql5SourceStatus,
  getPrimaryMql5File,
  isMql5SourceInSync,
  markMql5SourceManualEdit,
  summarizeMql5SourceChange,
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
  const [recoveryCandidate, setRecoveryCandidate] = useState<StrategyProjectRecoveryDraft | null>(null);
  const projectFileInputRef = useRef<HTMLInputElement | null>(null);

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
      if (found) {
        const recovery = readStrategyProjectRecoveryDraft(found.id);
        const serverUpdatedAt = Date.parse(found.updatedAt);
        if (recovery && (!Number.isFinite(serverUpdatedAt) || Date.parse(recovery.savedAt) > serverUpdatedAt)) {
          setRecoveryCandidate(recovery);
        } else {
          setRecoveryCandidate(null);
          if (recovery) clearStrategyProjectRecoveryDraft(found.id);
        }
      } else {
        setRecoveryCandidate(null);
      }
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
      const localRecovery = readStrategyProjectRecoveryDraft(fallbackProject.id);
      if (localRecovery) {
        setRecoveryCandidate(localRecovery);
        setCurrentProject(localRecovery.project);
        setCurrentProjectId(localRecovery.project.id);
        pendingSaveRef.current = localRecovery.project;
        pendingSavesByProjectRef.current.set(localRecovery.project.id, localRecovery.project);
      } else {
        setRecoveryCandidate(null);
        setCurrentProject(fallbackProject);
        setCurrentProjectId(fallbackProject.id);
      }
    } finally {
      setLoading(false);
    }
  }, [token, urlProjectId, navigate, sessionUser.id]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  // Save changes to the backend with debouncing and truthful persistence status.
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveTimersByProjectRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const saveRevisionRef = useRef(0);
  const saveRevisionsByProjectRef = useRef<Map<string, number>>(new Map());
  const pendingSaveRef = useRef<StrategyLabProject | null>(null);
  const pendingSavesByProjectRef = useRef<Map<string, StrategyLabProject>>(new Map());
  const activeProjectIdRef = useRef<string | null>(currentProjectId);
  activeProjectIdRef.current = currentProjectId;
  const localProjectServerIdRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const projectLifecycleLockRef = useRef(false);

  // Make a locally-created offline starter project eligible for the Retry action.
  useEffect(() => {
    if (currentProject?.id.startsWith('proj-local-') && saveState === 'error') {
      pendingSaveRef.current = currentProject;
      pendingSavesByProjectRef.current.set(currentProject.id, currentProject);
    }
  }, [currentProject, saveState]);

  const persistProject = useCallback(
    async (project: StrategyLabProject, revision: number) => {
      const isActive = () => activeProjectIdRef.current === project.id;
      if (isActive()) {
        setSaving(true);
        setSaveState('saving');
        setSaveError(null);
      }

      const writeProject = () => strategyLabApi.updateProject(token || '', project.id, {
        name: project.name,
        description: project.description,
        spec: project.spec,
        visualGraph: project.visualGraph,
        files: project.files,
      });
      const request = saveQueueRef.current.then(writeProject, writeProject);
      saveQueueRef.current = request.then(
        () => undefined,
        () => undefined
      );

      try {
        const savedResponse = await request;
        if (saveRevisionsByProjectRef.current.get(project.id) === revision) {
          pendingSavesByProjectRef.current.delete(project.id);
          if (pendingSaveRef.current?.id === project.id) pendingSaveRef.current = null;
          clearStrategyProjectRecoveryDraft(project.id);
          if (isActive()) {
            setSaveState('saved');
            setSaveError(null);
          }
        }
        return savedResponse.project;
      } catch (error) {
        if (saveRevisionsByProjectRef.current.get(project.id) === revision && isActive()) {
          setSaveState('error');
          setSaveError(
            error instanceof Error ? error.message : 'The project could not be saved.'
          );
        }
        throw error;
      } finally {
        if (isActive()) setSaving(false);
      }
    },
    [token]
  );

  // Flush the latest editor state before snapshots, restores, or exports.
  // This prevents the 700ms autosave debounce from racing those operations.
  const flushCurrentProject = useCallback(
    async (project: StrategyLabProject) => {
      const timer = saveTimersByProjectRef.current.get(project.id);
      if (timer) {
        clearTimeout(timer);
        saveTimersByProjectRef.current.delete(project.id);
      }
      if (saveTimeoutRef.current && pendingSaveRef.current?.id === project.id) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      const latest = pendingSavesByProjectRef.current.get(project.id) || project;
      const revision = saveRevisionsByProjectRef.current.get(project.id) ?? saveRevisionRef.current;
      return await persistProject(latest, revision);
    },
    [persistProject]
  );

  const queueSave = useCallback(
    (updated: StrategyLabProject) => {
      setCurrentProject(updated);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      pendingSaveRef.current = updated;
      pendingSavesByProjectRef.current.set(updated.id, updated);
      saveStrategyProjectRecoveryDraft(updated);
      const revision = ++saveRevisionRef.current;
      saveRevisionsByProjectRef.current.set(updated.id, revision);
      if (activeProjectIdRef.current === updated.id) {
        setSaveState('unsaved');
        setSaveError(null);
      }

      const previousTimer = saveTimersByProjectRef.current.get(updated.id);
      if (previousTimer) clearTimeout(previousTimer);
      const timer = setTimeout(() => {
        saveTimersByProjectRef.current.delete(updated.id);
        if (saveTimeoutRef.current === timer) saveTimeoutRef.current = null;
        void persistProject(updated, revision).catch(() => undefined);
      }, 700);
      saveTimersByProjectRef.current.set(updated.id, timer);
      saveTimeoutRef.current = timer;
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
        pendingSavesByProjectRef.current.delete(pendingProject.id);
        clearStrategyProjectRecoveryDraft(pendingProject.id);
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
    saveRevisionsByProjectRef.current.set(pendingProject.id, revision);
    pendingSavesByProjectRef.current.set(pendingProject.id, pendingProject);
    try {
      await persistProject(pendingProject, revision);
      showToast('Project saved successfully.');
    } catch {
      showToast('Save failed. Your local changes have been retained.');
    }
  }, [loadProjects, navigate, persistProject, showToast, token]);

  useEffect(
    () => () => {
      for (const timer of saveTimersByProjectRef.current.values()) clearTimeout(timer);
      saveTimersByProjectRef.current.clear();
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      // Flush the latest debounced project write when the workspace is unmounted
      // (for example, when navigating to another MEVO QUANT application).
      for (const pendingProject of pendingSavesByProjectRef.current.values()) {
        if (pendingProject.id.startsWith('proj-local-')) continue;
        const writePendingProject = () =>
          strategyLabApi.updateProject(token || '', pendingProject.id, {
            name: pendingProject.name,
            description: pendingProject.description,
            spec: pendingProject.spec,
            visualGraph: pendingProject.visualGraph,
            files: pendingProject.files,
          });
        const request = saveQueueRef.current.then(writePendingProject, writePendingProject);
        saveQueueRef.current = request.then(() => undefined, () => undefined);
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

  const handleRestoreRecoveryDraft = () => {
    if (!recoveryCandidate) return;
    const recovered = recoveryCandidate.project;
    setCurrentProject(recovered);
    setCurrentProjectId(recovered.id);
    setProjects((previous) => previous.map((project) => project.id === recovered.id ? recovered : project));
    pendingSaveRef.current = recovered;
    pendingSavesByProjectRef.current.set(recovered.id, recovered);
    setRecoveryCandidate(null);
    queueSave(recovered);
    showToast('Recovered local edits. Strategy Lab will retry saving them.');
  };

  const handleDiscardRecoveryDraft = () => {
    if (!recoveryCandidate) return;
    clearStrategyProjectRecoveryDraft(recoveryCandidate.project.id);
    setRecoveryCandidate(null);
    showToast('Local recovery copy discarded.');
  };

  // Switch only after the active project is safely persisted. Lock prevents
  // overlapping lifecycle actions from racing one another.
  const handleSelectProject = async (projId: string) => {
    const selected = projects.find((p) => p.id === projId);
    if (!selected || selected.id === activeProjectIdRef.current || projectLifecycleLockRef.current) return;
    projectLifecycleLockRef.current = true;
    const activeId = activeProjectIdRef.current;
    const pending = activeId
      ? pendingSavesByProjectRef.current.get(activeId) ||
        (pendingSaveRef.current?.id === activeId ? pendingSaveRef.current : null)
      : null;
    try {
      if (pending) await flushCurrentProject(pending);
      if (activeProjectIdRef.current !== activeId) return;

      setCurrentProjectId(selected.id);
      setCurrentProject(selected);
      pendingSaveRef.current = pendingSavesByProjectRef.current.get(selected.id) || null;
      const recovery = readStrategyProjectRecoveryDraft(selected.id);
      const serverUpdatedAt = Date.parse(selected.updatedAt);
      setRecoveryCandidate(
        recovery && (!Number.isFinite(serverUpdatedAt) || Date.parse(recovery.savedAt) > serverUpdatedAt)
          ? recovery
          : null
      );
      setSaveState(pendingSaveRef.current ? 'unsaved' : 'saved');
      setSaveError(null);
      navigate(`/strategy-lab/${selected.id}`);
    } catch {
      showToast('Project switch cancelled: the current project still has unsaved changes. Retry saving before switching.');
    } finally {
      projectLifecycleLockRef.current = false;
    }
  };

  // Create a project only after the current project's pending edits are safe.
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || projectLifecycleLockRef.current) return;
    projectLifecycleLockRef.current = true;
    const sourceProject = currentProject;
    try {
      setSaving(true);
      if (sourceProject && pendingSavesByProjectRef.current.has(sourceProject.id)) {
        await flushCurrentProject(sourceProject);
      }
      if (sourceProject && activeProjectIdRef.current !== sourceProject.id) return;
      const resp = await strategyLabApi.createProject(token || '', {
        name: newProjectName.trim(),
        projectType: newProjectType,
        description: newProjectDesc.trim() || undefined,
      });
      const created = resp.project;
      setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      setCurrentProject(created);
      setCurrentProjectId(created.id);
      pendingSaveRef.current = null;
      setRecoveryCandidate(null);
      setSaveState('saved');
      setSaveError(null);
      setShowNewProjectModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      navigate(`/strategy-lab/${created.id}`);
      showToast(`Project "${created.name}" created successfully.`);
    } catch {
      showToast('Project creation failed. Your current project and its local recovery copy were retained.');
    } finally {
      setSaving(false);
      projectLifecycleLockRef.current = false;
    }
  };

  // Duplicate the server's latest persisted version, never a stale pre-autosave copy.
  const handleDuplicateProject = async () => {
    const sourceProject = currentProject;
    if (!sourceProject || projectLifecycleLockRef.current) return;
    projectLifecycleLockRef.current = true;
    try {
      setSaving(true);
      if (pendingSavesByProjectRef.current.has(sourceProject.id)) {
        await flushCurrentProject(sourceProject);
      }
      if (activeProjectIdRef.current !== sourceProject.id) return;
      const resp = await strategyLabApi.duplicateProject(token || '', sourceProject.id);
      const duplicated = resp.project;
      setProjects((prev) => [duplicated, ...prev.filter((p) => p.id !== duplicated.id)]);
      setCurrentProject(duplicated);
      setCurrentProjectId(duplicated.id);
      pendingSaveRef.current = null;
      setRecoveryCandidate(null);
      setSaveState('saved');
      setSaveError(null);
      navigate(`/strategy-lab/${duplicated.id}`);
      showToast(`Duplicated project as "${duplicated.name}".`);
    } catch {
      showToast('Duplicate failed. Your original project and pending edits were retained.');
    } finally {
      setSaving(false);
      projectLifecycleLockRef.current = false;
    }
  };

  // Persist pending edits before deletion; remove local recovery only after server success.
  const handleDeleteProject = async () => {
    const target = currentProject;
    if (!target || projectLifecycleLockRef.current) return;
    if (projects.length <= 1) {
      showToast('Cannot delete the last remaining project in your workspace.');
      return;
    }
    const confirmDelete = window.confirm(`Are you sure you want to delete project "${target.name}"?`);
    if (!confirmDelete) return;
    projectLifecycleLockRef.current = true;
    try {
      setSaving(true);
      if (pendingSavesByProjectRef.current.has(target.id)) await flushCurrentProject(target);
      if (activeProjectIdRef.current !== target.id) return;
      await strategyLabApi.deleteProject(token || '', target.id);
      const remaining = projects.filter((p) => p.id !== target.id);
      const next = remaining[0];
      if (!next) throw new Error('Cannot delete the last remaining project.');
      const timer = saveTimersByProjectRef.current.get(target.id);
      if (timer) clearTimeout(timer);
      saveTimersByProjectRef.current.delete(target.id);
      pendingSavesByProjectRef.current.delete(target.id);
      saveRevisionsByProjectRef.current.delete(target.id);
      clearStrategyProjectRecoveryDraft(target.id);
      if (pendingSaveRef.current?.id === target.id) pendingSaveRef.current = null;
      setProjects(remaining);
      setCurrentProject(next);
      setCurrentProjectId(next.id);
      const nextPending = pendingSavesByProjectRef.current.get(next.id) || null;
      pendingSaveRef.current = nextPending;
      setSaveState(nextPending ? 'unsaved' : 'saved');
      setSaveError(null);
      const recovery = readStrategyProjectRecoveryDraft(next.id);
      const nextServerUpdatedAt = Date.parse(next.updatedAt);
      setRecoveryCandidate(
        recovery && (!Number.isFinite(nextServerUpdatedAt) || Date.parse(recovery.savedAt) > nextServerUpdatedAt)
          ? recovery
          : null
      );
      navigate(`/strategy-lab/${next.id}`);
      showToast('Project deleted.');
    } catch {
      showToast('Delete failed. The project and its recovery data were retained.');
    } finally {
      setSaving(false);
      projectLifecycleLockRef.current = false;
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

    const mql5Code = generateMql5FromSpec(currentProject.spec);
    const change = summarizeMql5SourceChange(primaryFile.content, mql5Code);
    if (!change.hasChanges && !primaryFile.manualOverride && isMql5SourceInSync(currentProject.spec, currentProject.files)) {
      showToast('MQL5 source is already up to date.');
      return;
    }

    const overwriteWarning = primaryFile.manualOverride
      ? 'This source contains manual edits that will be replaced.'
      : 'This will replace the current source with the generated version.';
    const diffSummary = change.hasChanges
      ? `Estimated line changes: ${change.changedLines} changed, ${change.addedLines} added, ${change.removedLines} removed.`
      : 'The source text is unchanged, but its sync metadata will be refreshed.';
    if (!window.confirm(`Regenerate MQL5 from the current Strategy Specification?\\n\\n${overwriteWarning}\\n${diffSummary}\\n\\nContinue?`)) {
      return;
    }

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
    const target = currentProject;
    if (!target) return;
    try {
      setSaving(true);
      await flushCurrentProject(target);
      const resp = await strategyLabApi.saveVersion(token || '', target.id, label);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) setCurrentProject(resp.project);
      showToast(`Snapshot version saved: "${label}"`);
    } catch {
      showToast('Failed to save version.');
    } finally {
      if (activeProjectIdRef.current === target.id) setSaving(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    const target = currentProject;
    if (!target) return;
    try {
      setSaving(true);
      await flushCurrentProject(target);
      const resp = await strategyLabApi.restoreVersion(token || '', target.id, versionId);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) {
        pendingSaveRef.current = null;
        pendingSavesByProjectRef.current.delete(target.id);
        clearStrategyProjectRecoveryDraft(target.id);
        setSaveState('saved');
        setSaveError(null);
        setCurrentProject(resp.project);
      }
      showToast('Version restored.');
    } catch {
      showToast('Failed to restore version.');
    } finally {
      if (activeProjectIdRef.current === target.id) setSaving(false);
    }
  };

  // Export a server-persisted, version-pinned snapshot to the offline Quant Lab package boundary.
  const handlePrepareQuantLabExport = async () => {
    const target = currentProject;
    if (!target) return;
    try {
      setSaving(true);
      const savedTarget = await flushCurrentProject(target);
      const readiness = validateProject(savedTarget);
      const blockingIssues = [
        ...readiness.specification.issues,
        ...readiness.logical.issues,
        ...readiness.staticCode.issues,
      ].filter((issue) => issue.severity === 'error');
      if (blockingIssues.length > 0) {
        setExportPackage(null);
        setDrawerOpen(true);
        showToast(`Export blocked: resolve ${blockingIssues.length} validation error(s) first.`);
        return;
      }
      const resp = await strategyLabApi.exportQuantLab(token || '', savedTarget.id, {
        expectedVersionNumber: savedTarget.currentVersionNumber,
        expectedUpdatedAt: savedTarget.updatedAt,
        expectedSpecHash: computeSpecHash(savedTarget.spec),
      });
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) setCurrentProject(resp.project);
      setExportPackage(resp.exportPackage);
      setDrawerOpen(true);
      showToast('Prepared version-pinned Quant Lab package. Import is not yet connected.');
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'status' in error && error.status === 409) {
        setExportPackage(null);
        setDrawerOpen(true);
        showToast(error instanceof Error ? error.message : 'Export blocked by validation or a stale project version.');
        return;
      }
      // Local fallback is an offline preview only; it is not a server-recorded handoff.
      const pkg = buildQuantLabExportPackage(target);
      setExportPackage(pkg);
      setDrawerOpen(true);
      showToast('Local package preview only; server handoff was not recorded.');
    } finally {
      if (activeProjectIdRef.current === target.id) setSaving(false);
    }
  };


  const handleExportProjectFile = async () => {
    if (!currentProject) return;
    try {
      await flushCurrentProject(currentProject);
      const content = buildStrategyProjectFile(currentProject);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${currentProject.name.trim().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '') || 'mevo-strategy'}.mevostrategy.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast('Strategy project file exported.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Project export failed.');
    }
  };

  const handleImportProjectFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_STRATEGY_PROJECT_FILE_BYTES) {
      showToast('Import rejected: project files must be 10 MB or smaller.');
      return;
    }

    if (projectLifecycleLockRef.current) {
      showToast('Another project operation is already in progress. Try the import again shortly.');
      return;
    }
    projectLifecycleLockRef.current = true;
    const sourceProject = currentProject;
    setSaving(true);
    try {
      if (sourceProject && pendingSavesByProjectRef.current.has(sourceProject.id)) {
        await flushCurrentProject(sourceProject);
      }
      if (sourceProject && activeProjectIdRef.current !== sourceProject.id) return;
      const raw = await file.text();
      const result = parseStrategyProjectFile(raw);
      if (!result.valid) {
        showToast(`Import rejected: ${result.errors[0]}`);
        return;
      }

      const imported = result.project;
      const importedName = imported.name.trim();
      let created: StrategyLabProject;
      try {
        const createdResponse = await strategyLabApi.createProject(token || '', {
          name: importedName,
          projectType: imported.projectType,
          description: imported.description,
        });
        try {
          const updatedResponse = await strategyLabApi.updateProject(token || '', createdResponse.project.id, {
            spec: imported.spec,
            visualGraph: imported.visualGraph,
            files: imported.files,
          });
          created = updatedResponse.project;
        } catch (error) {
          await strategyLabApi.deleteProject(token || '', createdResponse.project.id).catch(() => undefined);
          throw error;
        }
      } catch (error) {
        if (error instanceof Error && 'status' in error) throw error;
        const localId = `proj-local-import-${Date.now()}`;
        const local = createStarterProjectData({
          id: localId,
          ownerId: sessionUser.id,
          name: importedName,
          projectType: imported.projectType,
          mql5Generator: generateMql5FromSpec,
        });
        const now = new Date().toISOString();
        created = {
          ...local,
          description: imported.description,
          spec: imported.spec,
          visualGraph: imported.visualGraph,
          files: imported.files,
          versions: [{
            ...local.versions[0],
            spec: imported.spec,
            visualGraph: imported.visualGraph,
            files: imported.files,
            createdAt: now,
            label: 'Imported project snapshot',
          }],
        };
      }

      setProjects((previous) => [created, ...previous.filter((project) => project.id !== created.id)]);
      setCurrentProject(created);
      setCurrentProjectId(created.id);
      setSaveState(created.id.startsWith('proj-local-') ? 'error' : 'saved');
      setSaveError(created.id.startsWith('proj-local-') ? 'Imported project is local-only until the Strategy Lab service is available.' : null);
      pendingSaveRef.current = created.id.startsWith('proj-local-') ? created : null;
      if (created.id.startsWith('proj-local-')) {
        pendingSavesByProjectRef.current.set(created.id, created);
        saveStrategyProjectRecoveryDraft(created);
      } else {
        pendingSavesByProjectRef.current.delete(created.id);
      }
      setRecoveryCandidate(null);
      navigate(`/strategy-lab/${created.id}`);
      showToast(`Imported "${created.name}" as a separate project. Your open project was not overwritten.`);
    } catch (error) {
      showToast(error instanceof Error ? `Import failed: ${error.message}` : 'Project import failed.');
    } finally {
      setSaving(false);
      projectLifecycleLockRef.current = false;
    }
  };

  // AI Prompt submission
  const handleSubmitAiPrompt = async (mode: 'build-with-ai' | 'build-together', promptText: string) => {
    const target = currentProject;
    if (!target) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await strategyLabApi.runAiBuild(token || '', target.id, {
        mode,
        prompt: promptText,
      });
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) setCurrentProject(resp.project);
      showToast('AI Engineering proposal generated.');
    } catch (err) {
      if (activeProjectIdRef.current === target.id) {
        setAiError(err instanceof Error ? err.message : 'AI service request failed.');
      }
    } finally {
      if (activeProjectIdRef.current === target.id) setAiLoading(false);
    }
  };

  const handleAcceptAiProposal = async (proposalId: string) => {
    const target = currentProject;
    if (!target) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.acceptAiProposal(token || '', target.id, proposalId);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) setCurrentProject(resp.project);
      showToast('AI proposal applied to strategy.');
    } catch {
      showToast('Failed to accept AI proposal.');
    } finally {
      if (activeProjectIdRef.current === target.id) setSaving(false);
    }
  };

  const handleRejectAiProposal = async (proposalId: string) => {
    const target = currentProject;
    if (!target) return;
    try {
      setSaving(true);
      const resp = await strategyLabApi.rejectAiProposal(token || '', target.id, proposalId);
      setProjects((prev) => prev.map((p) => (p.id === resp.project.id ? resp.project : p)));
      if (activeProjectIdRef.current === target.id) setCurrentProject(resp.project);
      showToast('AI proposal rejected.');
    } catch {
      showToast('Failed to reject proposal.');
    } finally {
      if (activeProjectIdRef.current === target.id) setSaving(false);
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
    <div className="mevo-design-system flex h-screen min-h-[620px] w-full flex-col overflow-hidden bg-[var(--mevo-canvas)] text-[var(--mevo-text)]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-[var(--mevo-border)] bg-white px-4 py-2.5 text-xs text-[var(--mevo-text-secondary)] shadow-xl animate-fade-in">
          <Sparkles className="w-4 h-4 text-[var(--mevo-primary)]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Product header */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--mevo-border)] bg-white px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to the main MEVO website"
            title="Back to the main MEVO website"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--mevo-border)] bg-white px-2.5 py-2 text-[11px] font-semibold text-[var(--mevo-text-secondary)] transition-colors hover:border-[#B9C4D0] hover:bg-[var(--mevo-canvas)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Website</span>
          </button>
          <div className="mevo-brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white">M</div>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-[13px] font-bold tracking-[0.03em] text-[var(--mevo-text)]">MEVO QUANT</div>
            <div className="mt-0.5 text-[9px] font-semibold tracking-[0.12em] text-[var(--mevo-text-muted)]">STRATEGY LAB</div>
          </div>
          <div className="mx-2 hidden h-8 w-px shrink-0 bg-[var(--mevo-border)] md:block" />
          <div className="hidden min-w-0 md:block">
            <div className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--mevo-text-subtle)]">Workspace / Strategy Lab</div>
            <div className="mt-0.5 truncate font-display text-[13px] font-semibold text-[var(--mevo-text)]">{currentProject.name}</div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 text-[10px] text-[var(--mevo-text-muted)] sm:flex">
            <span className={saveState === 'error' ? 'h-2 w-2 rounded-full bg-[#B65B63]' : saveState === 'saved' ? 'h-2 w-2 rounded-full bg-[#1F8968]' : 'h-2 w-2 rounded-full bg-[#A9782D]'} />
            <span role="status" aria-live="polite" title={saveError ?? 'Project persistence status'} className="whitespace-nowrap">
              {saveState === 'saving'
                ? 'Saving changes'
                : saveState === 'unsaved'
                  ? 'Unsaved changes'
                  : saveState === 'error'
                    ? currentProject.id.startsWith('proj-local-')
                      ? 'Local-only · not saved'
                      : 'Save failed'
                    : saving
                      ? 'Working'
                      : 'All changes saved'}
            </span>
            {saveState === 'error' && (
              <>
                {currentProject.id.startsWith('proj-local-') && (
                  <span
                    className="hidden max-w-[190px] truncate text-[9px] font-medium text-[#A94752] xl:inline"
                    title="This starter project is held in memory only. Refreshing the page will discard unsaved changes."
                  >
                    Session only · refresh discards changes
                  </span>
                )}
                <button type="button" onClick={() => void handleRetrySave()} className="font-semibold text-[var(--mevo-primary)] underline underline-offset-2" title={saveError ?? 'Retry project save'}>Retry</button>
              </>
            )}
          </div>
          <span className="hidden rounded-md border border-[var(--mevo-border)] bg-[var(--mevo-canvas)] px-2.5 py-1.5 text-[9px] font-semibold tracking-wide text-[var(--mevo-text-secondary)] lg:inline-flex">MT5 / MQL5</span>
          {sessionUser.role === 'admin' && <span className="hidden rounded-md border border-[#C9E4D8] bg-[#EAF5F0] px-2 py-1.5 text-[9px] font-semibold text-[#1F8968] xl:inline-flex">ADMIN</span>}
          <button type="button" onClick={() => setDrawerOpen(true)} className="mevo-primary-action inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-[11px] font-semibold">
            <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
            Build &amp; Export
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Application navigation rail */}
        <nav aria-label="Strategy Lab navigation" className="mevo-nav-rail flex w-[60px] shrink-0 flex-col items-center gap-3 py-4">
          <button type="button" onClick={() => navigate('/strategy-lab')} title="Strategy Lab projects" aria-label="Strategy Lab projects" className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg text-[#BAC4CF] transition-colors hover:bg-[var(--mevo-dark-raised)] hover:text-white">
            <FolderGit2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="mb-1 h-px w-8 bg-white/10" />
          {([
            { id: 'visual' as const, icon: LayoutGrid, label: 'Visual Builder' },
            { id: 'ea' as const, icon: TrendingUp, label: 'EA Builder' },
            { id: 'indicator' as const, icon: Activity, label: 'Indicators' },
            { id: 'ai' as const, icon: Bot, label: 'AI Studio' },
            { id: 'code' as const, icon: Code2, label: 'MQL5 Editor' },
          ]).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} title={item.label} aria-label={item.label} aria-current={active ? 'page' : undefined}
                className={active ? 'relative flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--mevo-dark-raised)] text-white' : 'relative flex h-10 w-10 items-center justify-center rounded-lg text-[#98A6B5] transition-colors hover:bg-[var(--mevo-dark-raised)] hover:text-white'}>
                {active && <span className="absolute -left-[10px] top-2 h-6 w-[3px] rounded-r bg-[var(--mevo-gradient-light)]" />}
                <Icon className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          })}
          <div className="mt-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#9B83E3]/50 bg-[#30264A] text-[10px] font-semibold text-white">M</div>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Project command bar */}
          <div className="flex min-h-[52px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--mevo-border)] bg-white px-5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-[13px] font-semibold text-[var(--mevo-text)]">{currentProject.name}</h1>
                <span className="hidden rounded border border-[var(--mevo-border)] bg-[var(--mevo-canvas)] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-[var(--mevo-text-muted)] sm:inline-flex">{currentProject.projectType.replace('-', ' ')}</span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-[var(--mevo-text-subtle)]">{currentProject.description || 'Build and validate your strategy specification.'}</p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
              <input
                ref={projectFileInputRef}
                type="file"
                accept=".json,.mevostrategy.json,application/json"
                className="hidden"
                aria-label="Choose a Strategy Lab project file"
                onChange={(event) => void handleImportProjectFile(event)}
              />
              <button
                type="button"
                onClick={() => projectFileInputRef.current?.click()}
                disabled={saving}
                title="Import a project as a new workspace project"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mevo-border)] bg-white px-2.5 py-2 text-[10px] font-semibold text-[var(--mevo-text-secondary)] hover:border-[var(--mevo-primary)] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import
              </button>
              <button
                type="button"
                onClick={() => void handleExportProjectFile()}
                disabled={saving}
                title="Download a portable copy of this project"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mevo-border)] bg-white px-2.5 py-2 text-[10px] font-semibold text-[var(--mevo-text-secondary)] hover:border-[var(--mevo-primary)] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Project file
              </button>
              <select value={currentProject.id} onChange={(e) => handleSelectProject(e.target.value)} aria-label="Select Strategy Lab project" className="max-w-[220px] rounded-md border border-[var(--mevo-border)] bg-white px-2.5 py-2 text-[10px] font-medium text-[var(--mevo-text-secondary)] focus:border-[var(--mevo-primary)] focus:outline-none">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.projectType.toUpperCase()} · v{p.currentVersionNumber})</option>)}
              </select>
              <button type="button" onClick={() => setShowNewProjectModal(true)} title="Create New Project" aria-label="Create New Project" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--mevo-border)] bg-white text-[var(--mevo-text-muted)] transition-colors hover:bg-[#F1F4F7] hover:text-[var(--mevo-text)]"><Plus className="h-4 w-4" aria-hidden="true" /></button>
              <button type="button" onClick={handleDuplicateProject} title="Duplicate Project" aria-label="Duplicate Project" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--mevo-border)] bg-white text-[var(--mevo-text-muted)] transition-colors hover:bg-[#F1F4F7] hover:text-[var(--mevo-text)]"><Copy className="h-3.5 w-3.5" aria-hidden="true" /></button>
              <button type="button" onClick={handleDeleteProject} title="Delete Project" aria-label="Delete Project" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--mevo-border)] bg-white text-[#B65B63] transition-colors hover:bg-[#FBF0F1]"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
              <div className="mx-1 hidden h-6 w-px bg-[var(--mevo-border)] xl:block" />
              <button type="button" onClick={() => setDrawerOpen(true)} className={isSpecValid ? 'inline-flex items-center gap-1.5 rounded-md border border-[#C9E4D8] bg-[#EAF5F0] px-2.5 py-2 text-[10px] font-semibold text-[#1F8968] transition-colors hover:bg-[#DFF0E8]' : 'inline-flex items-center gap-1.5 rounded-md border border-[#E8C9CC] bg-[#FBF0F1] px-2.5 py-2 text-[10px] font-semibold text-[#A94752] transition-colors hover:bg-[#F7E6E8]'}>
                {isSpecValid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Activity className="h-3.5 w-3.5" />}
                <span>{isSpecValid ? 'Valid Specification' : errorCount + ' Error' + (errorCount === 1 ? '' : 's')}</span>
              </button>
              <button type="button" onClick={handlePrepareQuantLabExport} className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mevo-border-strong)] bg-[var(--mevo-primary-soft)] px-2.5 py-2 text-[10px] font-semibold text-[var(--mevo-primary-hover)] transition-colors hover:bg-[var(--mevo-primary-soft)]">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Export to Quant Lab</span>
                <span className="sm:hidden">Export</span>
              </button>
            </div>
          </div>

          {/* Workspace tabs */}
          <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[var(--mevo-border)] bg-white px-4">
            <div className="flex h-full min-w-0 items-center gap-1 overflow-x-auto">
              {([
                { id: 'visual' as const, label: 'Visual Strategy Builder', icon: LayoutGrid },
                { id: 'ea' as const, label: 'EA Architecture', icon: TrendingUp },
                { id: 'indicator' as const, label: 'Indicator Builder', icon: Activity },
                { id: 'code' as const, label: 'MQL5 Source Editor', icon: Code2 },
                { id: 'ai' as const, label: 'AI Development Studio', icon: Bot },
              ]).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={active ? 'inline-flex h-full shrink-0 items-center gap-2 border-b-2 border-[var(--mevo-primary)] px-3 text-[10px] font-semibold text-[var(--mevo-primary-hover)]' : 'inline-flex h-full shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-[10px] font-semibold text-[var(--mevo-text-muted)] transition-colors hover:bg-[#F8FAFC] hover:text-[var(--mevo-text-secondary)]'}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.id === 'ai' && currentProject.aiProposals.filter((p) => p.status === 'pending').length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[var(--mevo-primary)]" />}
                  </button>
                );
              })}
            </div>
            <div className="hidden shrink-0 items-center gap-2 text-[9px] font-mono text-[var(--mevo-text-subtle)] xl:flex">
              <span>TARGET: METATRADER 5</span><span>/</span><span>MQL5</span>
            </div>
          </div>
      {recoveryCandidate && recoveryCandidate.project.id === currentProject.id && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#E5C98B] bg-[#FFF8E8] px-5 py-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#79551A]">Unsent local changes found</div>
            <p className="mt-0.5 text-[10px] text-[#8A6A34]">A recovery copy from {new Date(recoveryCandidate.savedAt).toLocaleString()} is newer than the saved project. Restore it or discard it.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={handleDiscardRecoveryDraft} className="rounded-md border border-[#D9C89F] bg-white px-3 py-1.5 text-[10px] font-semibold text-[#79551A]">Discard</button>
            <button type="button" onClick={handleRestoreRecoveryDraft} className="rounded-md bg-[#79551A] px-3 py-1.5 text-[10px] font-semibold text-white">Restore changes</button>
          </div>
        </div>
      )}

      {/* Main Content Workspace Body */}
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--mevo-canvas)]">
        <main className="relative h-full min-w-0 flex-1 overflow-hidden bg-[var(--mevo-canvas)]">
          {activeTab === 'visual' && (
            <div className="h-full min-h-0 w-full">
              <VisualBuilderCanvas
                graph={currentProject.visualGraph}
                issues={allIssues}
                onGraphChange={handleGraphChange}
                onSelectAiTemplate={handleSelectAiTemplate}
              />
            </div>
          )}

          {activeTab === 'ea' && (
            <div className="h-full w-full overflow-y-auto bg-[var(--mevo-canvas)] p-6">
              <EaBuilderPanel spec={currentProject.spec} onSpecChange={handleSpecChange} />
            </div>
          )}

          {activeTab === 'indicator' && (
            <div className="h-full w-full overflow-y-auto bg-[var(--mevo-canvas)] p-6">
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
                sourceStatus={getMql5SourceStatus(currentProject.spec, currentProject.files)}
                onFileContentChange={handleFileContentChange}
                onRegenerateMql5={handleRegenerateMql5}
              />
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="h-full w-full overflow-y-auto bg-[var(--mevo-canvas)] p-6">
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
          <aside className="absolute right-0 top-0 z-30 flex h-full w-[min(430px,calc(100vw-1rem))] shrink-0 flex-col border-l border-[var(--mevo-border)] bg-white shadow-xl lg:relative lg:z-20">
            <div className="flex items-center justify-between border-b border-[var(--mevo-border)] bg-white px-4 py-3">
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold text-[var(--mevo-text)]">Build &amp; Export</div>
                <div className="mt-0.5 text-[10px] text-[var(--mevo-text-subtle)]">Validation · Versions · Quant Lab</div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mevo-border)] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[var(--mevo-text-muted)] transition-colors hover:border-[var(--mevo-primary)] hover:text-[var(--mevo-text)]"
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
        </div>
      </div>

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172230]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-xl border border-[var(--mevo-border)] bg-white p-6 text-[var(--mevo-text)] shadow-2xl">
            <h3 className="font-display text-lg font-bold">Create New Strategy Lab Project</h3>
            <p className="mt-1 text-xs text-[var(--mevo-text-muted)]">
              Select project architecture. MQL5 files and visual nodes will be configured automatically.
            </p>

            <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mevo-text-secondary)]">Project Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Gold Scalper Pro"
                  className="w-full rounded-md border border-[var(--mevo-border)] bg-white px-3 py-2 text-xs text-[var(--mevo-text)] focus:border-[var(--mevo-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mevo-text-secondary)]">Project Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewProjectType('expert-advisor')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'expert-advisor'
                        ? 'bg-[var(--mevo-primary-soft)] border-[var(--mevo-primary)] text-[var(--mevo-primary-hover)] font-semibold'
                        : 'bg-white border-[var(--mevo-border)] text-[var(--mevo-text-muted)] hover:text-[var(--mevo-text)]'
                    }`}
                  >
                    Expert Advisor
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProjectType('strategy')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'strategy'
                        ? 'bg-[var(--mevo-primary-soft)] border-[var(--mevo-primary)] text-[var(--mevo-primary-hover)] font-semibold'
                        : 'bg-white border-[var(--mevo-border)] text-[var(--mevo-text-muted)] hover:text-[var(--mevo-text)]'
                    }`}
                  >
                    Strategy Spec
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProjectType('indicator')}
                    className={`p-2.5 rounded-lg border text-xs text-center transition-colors ${
                      newProjectType === 'indicator'
                        ? 'bg-[var(--mevo-primary-soft)] border-[var(--mevo-primary)] text-[var(--mevo-primary-hover)] font-semibold'
                        : 'bg-white border-[var(--mevo-border)] text-[var(--mevo-text-muted)] hover:text-[var(--mevo-text)]'
                    }`}
                  >
                    Indicator
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--mevo-text-secondary)]">Description (Optional)</label>
                <textarea
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Trading logic, target symbols, and risk parameters..."
                  rows={3}
                  className="w-full rounded-md border border-[var(--mevo-border)] bg-white px-3 py-2 text-xs text-[var(--mevo-text)] focus:border-[var(--mevo-primary)] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="rounded-md border border-[var(--mevo-border)] bg-white px-4 py-2 text-xs text-[var(--mevo-text-muted)] hover:text-[var(--mevo-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newProjectName.trim() || saving}
                  className="rounded-md bg-[var(--mevo-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--mevo-primary-hover)] disabled:opacity-50"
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
