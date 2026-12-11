import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Code2,
  Copy,
  FolderPlus,
  GitBranch,
  Layers,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import { AiStudioPanel } from '../components/strategyLab/AiStudioPanel';
import { CodeEditorPanel } from '../components/strategyLab/CodeEditorPanel';
import { EaBuilderPanel } from '../components/strategyLab/EaBuilderPanel';
import { IndicatorBuilderPanel } from '../components/strategyLab/IndicatorBuilderPanel';
import { ApiError, strategyLabApi } from '../components/strategyLab/strategyLabClient';
import { ValidationAndExportDrawer } from '../components/strategyLab/ValidationAndExportDrawer';
import { VisualBuilderCanvas } from '../components/strategyLab/VisualBuilderCanvas';
import { specToVisualGraph, visualGraphToSpec } from '../strategyLab/graphSync';
import { generateMql5FromSpec } from '../strategyLab/mql5Generator';
import { computeSpecHash } from '../strategyLab/schema';
import {
  ProjectKind,
  QuantLabExportPackage,
  StrategyLabProject,
  StrategyLabUser,
  StrategySpecification,
  VisualGraphState,
} from '../strategyLab/types';
import { validateProject } from '../strategyLab/validationEngine';

type StudioTab = 'visual' | 'ea' | 'indicator' | 'code' | 'validation';

export function StrategyLabPage() {
  // Auth token stored strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<StrategyLabUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [projects, setProjects] = useState<StrategyLabProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>('visual');
  const [showAiDrawer, setShowAiDrawer] = useState(true);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjType, setNewProjType] = useState<ProjectKind>('expert-advisor');

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [exportPkg, setExportPkg] = useState<QuantLabExportPackage | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const validationReport = useMemo(
    () => (activeProject ? validateProject(activeProject) : null),
    [activeProject]
  );

  const replaceProjectInList = useCallback((updated: StrategyLabProject) => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((p) => (p.id === updated.id ? updated : p));
    });
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res =
        authMode === 'register'
          ? await strategyLabApi.register({
              email: authEmail,
              password: authPassword,
              fullName: authFullName,
            })
          : await strategyLabApi.login({
              email: authEmail,
              password: authPassword,
            });
      setAuthToken(res.token);
      setUser(res.user);
      const list = await strategyLabApi.listProjects(res.token);
      setProjects(list.projects);
      if (list.projects[0]) {
        setActiveProjectId(list.projects[0].id);
      }
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const persistActiveProject = useCallback(
    async (proj: StrategyLabProject) => {
      if (!authToken) return;
      setSaveState('saving');
      try {
        const res = await strategyLabApi.updateProject(authToken, proj.id, {
          name: proj.name,
          description: proj.description,
          spec: proj.spec,
          visualGraph: proj.visualGraph,
          files: proj.files,
        });
        replaceProjectInList(res.project);
        setSaveState('saved');
      } catch (err) {
        setSaveState('error');
        setStatusMessage(err instanceof Error ? err.message : 'Failed to save project.');
      }
    },
    [authToken, replaceProjectInList]
  );

  // Debounced autosave when project edits occur
  useEffect(() => {
    if (!authToken || !activeProject || saveState !== 'dirty') return;
    const timer = setTimeout(() => {
      void persistActiveProject(activeProject);
    }, 900);
    return () => clearTimeout(timer);
  }, [authToken, activeProject, saveState, persistActiveProject]);

  const applySpecMutation = useCallback(
    (nextSpecRaw: StrategySpecification, rebuildGraph = false) => {
      if (!activeProject) return;
      const nextSpec: StrategySpecification = {
        ...nextSpecRaw,
        sourceAssociations: {
          ...nextSpecRaw.sourceAssociations,
          lastSyncedSpecHash: computeSpecHash(nextSpecRaw),
        },
      };
      const entryFile = activeProject.files.find((f) => f.path === 'src/Main.mq5');
      const now = new Date().toISOString();
      const regeneratedMql5 = generateMql5FromSpec(nextSpec);
      const nextFiles = activeProject.files.map((f) => {
        if (f.path === 'src/Main.mq5' && !f.manualOverride) {
          return { ...f, content: regeneratedMql5, updatedAt: now };
        }
        if (f.path === 'config/strategy.spec.json') {
          return { ...f, content: JSON.stringify(nextSpec, null, 2), updatedAt: now };
        }
        return f;
      });
      if (!entryFile) {
        nextFiles.unshift({
          path: 'src/Main.mq5',
          language: 'mql5',
          content: regeneratedMql5,
          updatedAt: now,
        });
      }

      const nextProject: StrategyLabProject = {
        ...activeProject,
        name: nextSpec.name,
        description: nextSpec.description,
        projectType: nextSpec.projectType,
        spec: nextSpec,
        visualGraph: rebuildGraph ? specToVisualGraph(nextSpec) : activeProject.visualGraph,
        files: nextFiles,
        updatedAt: now,
      };
      replaceProjectInList(nextProject);
      setSaveState('dirty');
    },
    [activeProject, replaceProjectInList]
  );

  const handleGraphChange = useCallback(
    (nextGraph: VisualGraphState) => {
      if (!activeProject) return;
      const syncedSpec = visualGraphToSpec(activeProject.spec, nextGraph);
      const now = new Date().toISOString();
      const mql5 = generateMql5FromSpec(syncedSpec);
      const nextFiles = activeProject.files.map((f) => {
        if (f.path === 'src/Main.mq5' && !f.manualOverride) {
          return { ...f, content: mql5, updatedAt: now };
        }
        if (f.path === 'config/strategy.spec.json') {
          return { ...f, content: JSON.stringify(syncedSpec, null, 2), updatedAt: now };
        }
        return f;
      });
      const updated: StrategyLabProject = {
        ...activeProject,
        spec: syncedSpec,
        visualGraph: nextGraph,
        files: nextFiles,
        updatedAt: now,
      };
      replaceProjectInList(updated);
      setSaveState('dirty');
    },
    [activeProject, replaceProjectInList]
  );

  const handleFileContentChange = useCallback(
    (filePath: string, nextContent: string) => {
      if (!activeProject) return;
      const now = new Date().toISOString();
      const nextFiles = activeProject.files.map((f) =>
        f.path === filePath
          ? { ...f, content: nextContent, manualOverride: true, updatedAt: now }
          : f
      );
      replaceProjectInList({ ...activeProject, files: nextFiles, updatedAt: now });
      setSaveState('dirty');
    },
    [activeProject, replaceProjectInList]
  );

  const handleRegenerateMql5 = useCallback(() => {
    if (!activeProject) return;
    const now = new Date().toISOString();
    const specWithHash: StrategySpecification = {
      ...activeProject.spec,
      sourceAssociations: {
        ...activeProject.spec.sourceAssociations,
        lastSyncedSpecHash: computeSpecHash(activeProject.spec),
      },
    };
    const mql5 = generateMql5FromSpec(specWithHash);
    const nextFiles = activeProject.files.map((f) =>
      f.path === 'src/Main.mq5'
        ? { ...f, content: mql5, manualOverride: false, updatedAt: now }
        : f
    );
    replaceProjectInList({
      ...activeProject,
      spec: specWithHash,
      files: nextFiles,
      updatedAt: now,
    });
    setSaveState('dirty');
    setStatusMessage('Regenerated MQL5 source directly from Strategy Specification.');
  }, [activeProject, replaceProjectInList]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !newProjName.trim()) return;
    try {
      const res = await strategyLabApi.createProject(authToken, {
        name: newProjName.trim(),
        projectType: newProjType,
      });
      replaceProjectInList(res.project);
      setActiveProjectId(res.project.id);
      setShowNewProjectModal(false);
      setNewProjName('');
      setActiveTab(newProjType === 'indicator' ? 'indicator' : 'visual');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to create project.');
    }
  };

  const handleDuplicateProject = async () => {
    if (!authToken || !activeProject) return;
    try {
      const res = await strategyLabApi.duplicateProject(authToken, activeProject.id);
      replaceProjectInList(res.project);
      setActiveProjectId(res.project.id);
      setStatusMessage(`Duplicated project as "${res.project.name}".`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to duplicate project.');
    }
  };

  const handleDeleteProject = async () => {
    if (!authToken || !activeProject || projects.length <= 1) return;
    try {
      await strategyLabApi.deleteProject(authToken, activeProject.id);
      const remaining = projects.filter((p) => p.id !== activeProject.id);
      setProjects(remaining);
      setActiveProjectId(remaining[0]?.id ?? null);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  const handleAiPrompt = async (mode: 'build-with-ai' | 'build-together', prompt: string) => {
    if (!authToken || !activeProject) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await strategyLabApi.runAiBuild(authToken, activeProject.id, { mode, prompt });
      replaceProjectInList(res.project);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptProposal = async (proposalId: string) => {
    if (!authToken || !activeProject) return;
    setAiError(null);
    try {
      const res = await strategyLabApi.acceptAiProposal(authToken, activeProject.id, proposalId);
      replaceProjectInList(res.project);
      setStatusMessage('Applied AI proposal across Specification, Visual Graph, and MQL5 Source.');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to accept AI proposal.');
    }
  };

  const handleRejectProposal = async (proposalId: string) => {
    if (!authToken || !activeProject) return;
    try {
      const res = await strategyLabApi.rejectAiProposal(authToken, activeProject.id, proposalId);
      replaceProjectInList(res.project);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to reject AI proposal.');
    }
  };

  if (!authToken || !user) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#0B0814] text-white py-14 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl bg-[#130E22] border border-[#352252] shadow-2xl p-7 space-y-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#55D8F2]">
              MEVO Strategy Lab · Workspace Access
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1.5">
              {authMode === 'register' ? 'Create Studio Account' : 'Sign In to Strategy Lab'}
            </h1>
            <p className="text-xs text-white/65 mt-2 leading-relaxed">
              Projects, versions, AI change history, and Quant Lab export packages are isolated per authenticated account and persisted on the server.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0814] border border-[#2D1F4B]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                authMode === 'register' ? 'bg-[#8755E8] text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                authMode === 'login' ? 'bg-[#8755E8] text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg bg-rose-950/80 border border-rose-500/40 p-3 text-xs text-rose-200"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-white/80">Full Name</span>
                <input
                  type="text"
                  required
                  value={authFullName}
                  onChange={(e) => setAuthFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-white/80">Work Email</span>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="trader@desk.io"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-white/80">Password (min 8 chars)</span>
              <input
                type="password"
                required
                minLength={8}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] hover:brightness-110 disabled:opacity-50"
            >
              {authBusy
                ? 'Authenticating...'
                : authMode === 'register'
                  ? 'Initialize Strategy Lab Workspace'
                  : 'Enter Strategy Lab Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#0B0814] text-white pb-10">
      {/* Studio Top Bar */}
      <div className="border-b border-[#241638] bg-[#130E22] px-4 sm:px-6 py-3">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#55D8F2]">
                MEVO Strategy Lab · {activeProject?.projectType ?? 'Studio'}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <label className="flex items-center">
                  <span className="sr-only">Select active project</span>
                  <select
                    value={activeProject?.id ?? ''}
                    onChange={(e) => setActiveProjectId(e.target.value)}
                    className="bg-[#0B0814] border border-[#352252] rounded-lg px-3 py-1.5 text-sm font-display font-semibold text-white focus:border-[#8755E8] focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.projectType})
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(true)}
                  aria-label="Create new project"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateProject}
                  aria-label="Duplicate active project"
                  className="inline-flex items-center justify-center p-1.5 rounded-lg text-white/80 bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={projects.length <= 1}
                  onClick={handleDeleteProject}
                  aria-label="Delete active project"
                  className="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-300 bg-[#1B1330] hover:bg-rose-950/60 border border-[#352252] disabled:opacity-30"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-mono text-white/60">
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'dirty'
                  ? 'Unsaved edits'
                  : saveState === 'error'
                    ? 'Save error'
                    : 'Saved'}
            </span>
            {activeProject && (
              <button
                type="button"
                onClick={() => void persistActiveProject(activeProject)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
              >
                <Save className="w-3.5 h-3.5 text-[#35D6A0]" aria-hidden="true" />
                <span>Save Now</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAiDrawer((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showAiDrawer
                  ? 'bg-[#8755E8]/25 border-[#AD78FF] text-white'
                  : 'bg-[#1B1330] border-[#352252] text-white/80'
              }`}
            >
              <Bot className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthToken(null);
                setUser(null);
                setProjects([]);
              }}
              aria-label="Sign out of Strategy Lab"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/70 hover:text-white bg-[#1B1330] border border-[#352252]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{user.fullName}</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="max-w-[1600px] mx-auto mt-3 pt-3 border-t border-[#241638] flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Strategy Lab workspace modes" className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'visual', label: 'Visual Builder', icon: Layers },
                { id: 'ea', label: 'EA Config & Risk', icon: Sliders },
                { id: 'indicator', label: 'Indicator Builder', icon: Activity },
                { id: 'code', label: 'Code Editor (MQL5)', icon: Code2 },
                { id: 'validation', label: 'Validation, Versions & Export', icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#8755E8] text-white shadow-[0_0_16px_rgba(135,85,232,0.4)]'
                      : 'bg-[#0B0814] text-white/75 hover:text-white border border-[#2D1F4B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {validationReport && (
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="text-white/60">
                <GitBranch className="w-3 h-3 inline mr-1" aria-hidden="true" />
                v{activeProject?.currentVersionNumber}
              </span>
              <span
                className={
                  validationReport.specification.valid && validationReport.logical.valid
                    ? 'text-[#35D6A0]'
                    : 'text-rose-400'
                }
              >
                Spec/Logic: {validationReport.specification.valid && validationReport.logical.valid ? 'OK' : 'Issues'}
              </span>
              <span className="text-amber-300">MetaEditor: Not Connected</span>
            </div>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-3">
          <div className="rounded-lg bg-[#1B1330] border border-[#55D8F2]/40 px-4 py-2 text-xs text-[#55D8F2] flex items-center justify-between">
            <span>{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage(null)} className="underline text-white">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Body */}
      {activeProject && validationReport && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={showAiDrawer ? 'xl:col-span-9' : 'xl:col-span-12'}>
            {activeTab === 'visual' && (
              <VisualBuilderCanvas
                graph={activeProject.visualGraph}
                issues={[
                  ...validationReport.specification.issues,
                  ...validationReport.logical.issues,
                ]}
                onGraphChange={handleGraphChange}
              />
            )}

            {activeTab === 'ea' && (
              <EaBuilderPanel
                spec={activeProject.spec}
                onSpecChange={(nextSpec) => applySpecMutation(nextSpec, false)}
              />
            )}

            {activeTab === 'indicator' && (
              <IndicatorBuilderPanel
                spec={activeProject.spec}
                onSpecChange={(nextSpec) => applySpecMutation(nextSpec, false)}
              />
            )}

            {activeTab === 'code' && (
              <CodeEditorPanel
                projectName={activeProject.name}
                files={activeProject.files}
                issues={validationReport.staticCode.issues}
                specSourceInSync={validationReport.staticCode.specSourceInSync}
                onFileContentChange={handleFileContentChange}
                onRegenerateMql5={handleRegenerateMql5}
              />
            )}

            {activeTab === 'validation' && (
              <ValidationAndExportDrawer
                project={activeProject}
                report={validationReport}
                exportPackage={exportPkg}
                busy={saveState === 'saving'}
                onSaveVersion={async (label) => {
                  if (!authToken) return;
                  const res = await strategyLabApi.saveVersion(authToken, activeProject.id, label);
                  replaceProjectInList(res.project);
                  setStatusMessage(`Saved snapshot v${res.project.currentVersionNumber}.`);
                }}
                onRestoreVersion={async (versionId) => {
                  if (!authToken) return;
                  const res = await strategyLabApi.restoreVersion(
                    authToken,
                    activeProject.id,
                    versionId
                  );
                  replaceProjectInList(res.project);
                  setStatusMessage('Restored historical project version.');
                }}
                onPrepareQuantLabExport={async () => {
                  if (!authToken) return;
                  const res = await strategyLabApi.exportQuantLab(authToken, activeProject.id);
                  replaceProjectInList(res.project);
                  setExportPkg(res.exportPackage);
                  setStatusMessage('Generated Quant Lab integration export package.');
                }}
              />
            )}
          </div>

          {showAiDrawer && (
            <div className="xl:col-span-3 h-[700px]">
              <AiStudioPanel
                proposals={activeProject.aiProposals}
                loading={aiLoading}
                errorMessage={aiError}
                onSubmitPrompt={handleAiPrompt}
                onAcceptProposal={handleAcceptProposal}
                onRejectProposal={handleRejectProposal}
              />
            </div>
          )}
        </div>
      )}

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new Strategy Lab project"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#130E22] border border-[#352252] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-[#55D8F2]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-white">
                Create Strategy Lab Project
              </h2>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-white/80">Project Name</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="e.g., London Breakout ATR EA"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-white/80">Project Type</span>
                <select
                  value={newProjType}
                  onChange={(e) => setNewProjType(e.target.value as ProjectKind)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                >
                  <option value="expert-advisor">Expert Advisor (MQL5 EA)</option>
                  <option value="strategy">Trading Strategy Definition</option>
                  <option value="indicator">Custom Technical Indicator (MQL5)</option>
                </select>
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white bg-[#1B1330]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#8755E8] hover:bg-[#AD78FF]"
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
