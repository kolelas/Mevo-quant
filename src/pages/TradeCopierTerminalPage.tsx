import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, ArrowLeftRight, Bell, BookOpen, Check, ChevronRight, CircleHelp, Clock3, Cpu, Gauge, GitBranch, LayoutDashboard, Plus, Pencil, Radio, RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, Trash2, Users, X } from 'lucide-react';
import './trade-copier-terminal.css';
import { removeDestinationMapping, updateDestinationMapping } from '../tradeCopier/routing';
import { sanitizeWorkspaceSnapshot, validateWorkspace, type WorkspaceAccount, type WorkspaceEvent, type WorkspaceSnapshot } from '../tradeCopier/workspace';
import { runLocalSimulation, type SimulationResult } from '../tradeCopier/simulation';
import { buildRoutingPreview, type PreviewDirection, type PreviewSession } from '../tradeCopier/routingPreview';
import { OFFLINE_CONNECTION_ADAPTERS, runOfflineConnectionCheck, sanitizeOfflineConnectionChecks, type OfflineConnectionCheck } from '../tradeCopier/connectionInfrastructure';
import { formatConnectionProfileMappings, sanitizeConnectionProfiles, validateConnectionProfileDraft, type ConnectionProfile } from '../tradeCopier/connectionProfiles';
import { createImportedDestinationMapping, evaluateProfileAssignment, sanitizeConnectionWorkspaceBackup } from '../tradeCopier/profileWorkspace';

type Section = 'overview' | 'accounts' | 'routing' | 'connections' | 'simulation' | 'controls' | 'monitoring' | 'history' | 'settings';
type Account = WorkspaceAccount;
type EventRow = WorkspaceEvent;

const STORAGE_KEY = 'mevo.trade-copier.workspace.v1';
const CONNECTION_HISTORY_KEY = 'mevo.trade-copier.connection-checks.v1';
const CONNECTION_PROFILES_KEY = 'mevo.trade-copier.connection-profiles.v1';
function loadConnectionProfiles(): ConnectionProfile[] {
  try { const raw = window.localStorage.getItem(CONNECTION_PROFILES_KEY); return raw ? sanitizeConnectionProfiles(JSON.parse(raw)) : []; }
  catch { return []; }
}
function loadConnectionChecks(): OfflineConnectionCheck[] {
  try {
    const raw = window.localStorage.getItem(CONNECTION_HISTORY_KEY);
    return raw ? sanitizeOfflineConnectionChecks(JSON.parse(raw)) : [];
  } catch { return []; }
}
function loadWorkspace(defaults: WorkspaceSnapshot): WorkspaceSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeWorkspaceSnapshot(JSON.parse(raw), defaults) : defaults;
  } catch { return defaults; }
}
function createLocalId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const initialAccounts: Account[] = [
  { id: 'MC-001', name: 'Primary Strategy A', role: 'Source', venue: 'Demo MT5 · London', balance: 25000, status: 'Ready' },
  { id: 'AC-101', name: 'Evaluation Profile 01', role: 'Destination', venue: 'Demo MT5 · New York', balance: 10000, status: 'Ready' },
  { id: 'AC-102', name: 'Evaluation Profile 02', role: 'Destination', venue: 'Demo MT5 · Frankfurt', balance: 5000, status: 'Paused' },
];
const initialEvents: EventRow[] = [
  { id: 1, time: '09:42:18', type: 'Configuration', detail: 'Workspace profile loaded', status: 'INFO' },
  { id: 2, time: '09:41:02', type: 'Validation', detail: 'Destination profile AC-101 passed local checks', status: 'PASS' },
  { id: 3, time: '09:39:46', type: 'Risk control', detail: 'Daily limit profile is enabled in simulation', status: 'PASS' },
  { id: 4, time: '09:36:11', type: 'Workspace', detail: 'Demo topology refreshed', status: 'INFO' },
];

const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'accounts', label: 'Account profiles', icon: Users },
  { id: 'routing', label: 'Routing matrix', icon: GitBranch },
  { id: 'connections', label: 'Connection hub', icon: Radio },
  { id: 'simulation', label: 'Simulation lab', icon: Cpu },
  { id: 'controls', label: 'Risk controls', icon: ShieldCheck },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'history', label: 'Event history', icon: Clock3 },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export function TradeCopierTerminalPage() {
  const [section, setSection] = useState<Section>('overview');
  const [initialWorkspace] = useState(() => loadWorkspace({ accounts: initialAccounts, events: initialEvents, dailyLimit: 2, maxProfiles: 3, requireReview: true, paused: false, mapping: { 'AC-101': true, 'AC-102': false } }));
  const [accounts, setAccounts] = useState<Account[]>(initialWorkspace.accounts);
  const [events, setEvents] = useState<EventRow[]>(initialWorkspace.events);
  const [search, setSearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState<'ALL' | 'INFO' | 'PASS' | 'REVIEW' | 'ERROR'>('ALL');
  const [dailyLimit, setDailyLimit] = useState(initialWorkspace.dailyLimit);
  const [maxProfiles, setMaxProfiles] = useState(initialWorkspace.maxProfiles);
  const [requireReview, setRequireReview] = useState(initialWorkspace.requireReview);
  const [paused, setPaused] = useState(initialWorkspace.paused);
  const [mapping, setMapping] = useState<Record<string, boolean>>(initialWorkspace.mapping);
  const [notice, setNotice] = useState('Workspace ready · simulation mode');
  const [showNotice, setShowNotice] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'Source' | 'Destination'>('Destination');
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editBalance, setEditBalance] = useState('');
  const [editRole, setEditRole] = useState<'Source' | 'Destination'>('Destination');
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [connectionChecks, setConnectionChecks] = useState<OfflineConnectionCheck[]>(() => typeof window === 'undefined' ? [] : loadConnectionChecks());
  const [connectionProfiles, setConnectionProfiles] = useState<ConnectionProfile[]>(() => typeof window === 'undefined' ? [] : loadConnectionProfiles());
  const [editingConnectionProfileId, setEditingConnectionProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [profileAdapter, setProfileAdapter] = useState('mt5-demo');
  const [profileEnvironment, setProfileEnvironment] = useState<'DEMO' | 'SANDBOX'>('DEMO');
  const [profileMappings, setProfileMappings] = useState('EURUSD=EURUSD.DEMO\\nXAUUSD=GOLD');
  const [profileErrors, setProfileErrors] = useState<string[]>([]);
  const [simulationRunAt, setSimulationRunAt] = useState('');
  const [previewSymbol, setPreviewSymbol] = useState('EURUSD');
  const [previewAliases, setPreviewAliases] = useState<Record<string, string>>({});
  const [previewDirection, setPreviewDirection] = useState<PreviewDirection>('Any');
  const [previewSession, setPreviewSession] = useState<PreviewSession>('Any');

  useEffect(() => {
    try {
      const snapshot: WorkspaceSnapshot = { accounts, events, dailyLimit, maxProfiles, requireReview, paused, mapping };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch { /* Storage may be unavailable; the workspace remains usable for this session. */ }
  }, [accounts, events, dailyLimit, maxProfiles, requireReview, paused, mapping]);

  useEffect(() => {
    try { window.localStorage.setItem(CONNECTION_HISTORY_KEY, JSON.stringify(sanitizeOfflineConnectionChecks(connectionChecks))); }
    catch { /* Connection diagnostics remain available for the current session. */ }
  }, [connectionChecks]);

  useEffect(() => {
    try { window.localStorage.setItem(CONNECTION_PROFILES_KEY, JSON.stringify(sanitizeConnectionProfiles(connectionProfiles))); }
    catch { /* Profile configuration remains available for this session. */ }
  }, [connectionProfiles]);

  const addEvent = (type: string, detail: string, status = 'INFO') => {
    setEvents(list => [{ id: createLocalId('EVT'), time: new Date().toLocaleTimeString('en-GB'), type, detail, status }, ...list].slice(0, 100));
    setNotice(detail);
    setShowNotice(true);
  };
  const readyCount = accounts.filter(a => a.status === 'Ready').length;
  const destinations = accounts.filter(a => a.role === 'Destination');
  const routingPreview = useMemo(() => buildRoutingPreview({ sourceSymbol: previewSymbol, sampleDirection: 'Long', sampleSession: 'London', directionFilter: previewDirection, sessionFilter: previewSession, aliases: previewAliases, destinations: destinations.map(account => ({ id: account.id, name: account.name, status: account.status, enabled: mapping[account.id] ?? false })) }), [previewSymbol, previewAliases, previewDirection, previewSession, destinations, mapping]);
  const filteredEvents = useMemo(() => events.filter(e => (historyStatus === 'ALL' || e.status.toUpperCase() === historyStatus) && (e.type + ' ' + e.detail + ' ' + e.status).toLowerCase().includes(search.toLowerCase())), [events, search, historyStatus]);
  const eventCounts = useMemo(() => ({ total: events.length, pass: events.filter(e => e.status.toUpperCase() === 'PASS').length, review: events.filter(e => e.status.toUpperCase() === 'REVIEW').length, errors: events.filter(e => e.status.toUpperCase() === 'ERROR').length }), [events]);
  const resetDemoWorkspace = () => {
    setAccounts(initialAccounts);
    setEvents(initialEvents);
    setMapping({ 'AC-101': true, 'AC-102': false });
    setDailyLimit(2);
    setMaxProfiles(3);
    setRequireReview(true);
    setPaused(false);
    setConnectionProfiles([]);
    setConnectionChecks([]);
    setSimulationResult(null);
    setSimulationRunAt('');
    setEditingAccountId(null);
    resetConnectionProfileForm();
    setSearch('');
    setHistoryStatus('ALL');
    setPreviewSymbol('EURUSD');
    setPreviewAliases({});
    setPreviewDirection('Any');
    setPreviewSession('Any');
    setNewName('');
    setNewRole('Destination');
    setEditName('');
    setEditVenue('');
    setEditBalance('');
    setEditRole('Destination');
    setShowNotice(true);
    setShowAdd(false);
    setShowResetConfirm(false);
    setNotice('Demo workspace reset to initial state');
  };
  const resetConnectionProfileForm = () => {
    setEditingConnectionProfileId(null); setProfileName(''); setProfileAdapter('mt5-demo'); setProfileEnvironment('DEMO');
    setProfileMappings('EURUSD=EURUSD.DEMO\\nXAUUSD=GOLD'); setProfileErrors([]);
  };
  const editConnectionProfile = (profile: ConnectionProfile) => {
    setEditingConnectionProfileId(profile.id); setProfileName(profile.name); setProfileAdapter(profile.adapterId);
    setProfileEnvironment(profile.environment); setProfileMappings(formatConnectionProfileMappings(profile)); setProfileErrors([]);
  };
  const saveConnectionProfile = () => {
    const validation = validateConnectionProfileDraft({ name: profileName, adapterId: profileAdapter, environment: profileEnvironment, mappingsText: profileMappings }, connectionProfiles, editingConnectionProfileId ?? undefined);
    setProfileErrors(validation.errors);
    if (validation.errors.length) { addEvent('Connection profile', validation.errors.join(' '), 'REVIEW'); return; }
    const timestamp = new Date().toISOString();
    if (editingConnectionProfileId) {
      const current = connectionProfiles.find(profile => profile.id === editingConnectionProfileId);
      if (!current) { resetConnectionProfileForm(); return; }
      setConnectionProfiles(list => list.map(profile => profile.id === editingConnectionProfileId ? { ...profile, name: profileName.trim(), adapterId: profileAdapter as ConnectionProfile['adapterId'], environment: profileEnvironment, symbolLabels: validation.symbolLabels, updatedAt: timestamp } : profile));
      addEvent('Connection profile', current.name + ' local provider profile updated.', 'PASS');
    } else {
      if (connectionProfiles.length >= 30) { setProfileErrors(['The local profile limit of 30 has been reached.']); return; }
      setConnectionProfiles(list => [...list, { id: createLocalId('CONN'), name: profileName.trim(), adapterId: profileAdapter as ConnectionProfile['adapterId'], environment: profileEnvironment, symbolLabels: validation.symbolLabels, createdAt: timestamp, updatedAt: timestamp }]);
      addEvent('Connection profile', profileName.trim() + ' local provider profile created.', 'PASS');
    }
    resetConnectionProfileForm();
  };
  const removeConnectionProfile = (profile: ConnectionProfile) => {
    if (!window.confirm('Remove this local provider-profile label? Any account assignments using it will be cleared.')) return;
    setConnectionProfiles(list => list.filter(item => item.id !== profile.id));
    setAccounts(list => list.map(account => account.connectionProfileId === profile.id ? { ...account, connectionProfileId: null } : account));
    if (editingConnectionProfileId === profile.id) resetConnectionProfileForm();
    addEvent('Connection profile', profile.name + ' local provider profile removed.');
  };
  const assignConnectionProfile = (accountId: string, profileId: string) => {
    const account = accounts.find(item => item.id === accountId);
    const profile = connectionProfiles.find(item => item.id === profileId);
    setAccounts(list => list.map(item => item.id === accountId ? { ...item, connectionProfileId: profileId || null } : item));
    addEvent('Profile assignment', profile ? (account?.name ?? accountId) + ' assigned to local profile ' + profile.name + '.' : (account?.name ?? accountId) + ' unassigned from its local provider profile.');
  };
  const exportConnectionWorkspace = () => {
    const safeAccounts = accounts.map(({ id, name, role, status, venue, balance, connectionProfileId }) => ({ id, name, role, status, venue, balance, connectionProfileId: connectionProfileId ?? null }));
    const payload = { version: 1, exportedAt: new Date().toISOString(), accounts: safeAccounts, connectionProfiles };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'mevo-trade-copier-pro-workspace.json'; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    addEvent('Workspace backup', 'Sanitized local profile configuration exported.');
  };
  const importConnectionWorkspace = (file: File) => {
    if (file.size > 1024 * 1024) { addEvent('Workspace backup', 'Import rejected: backup files must be 1 MB or smaller.', 'REVIEW'); return; }
    if (!window.confirm('Importing a workspace replaces the current local account and provider-profile lists. Export a backup first if you want to keep the current setup. Continue?')) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = sanitizeConnectionWorkspaceBackup(JSON.parse(String(reader.result)));
        if (!imported) { addEvent('Workspace backup', 'Import rejected: unsupported or invalid backup structure.', 'REVIEW'); return; }
        setConnectionProfiles(imported.connectionProfiles);
        setAccounts(imported.accounts);
        setMapping(createImportedDestinationMapping(imported.accounts));
        setEditingAccountId(null);
        setEditName('');
        setEditVenue('');
        setEditBalance('');
        setEditRole('Destination');
        setNewName('');
        setNewRole('Destination');
        setShowAdd(false);
        resetConnectionProfileForm();
        setSimulationResult(null);
        setSimulationRunAt('');
        setPreviewSymbol('EURUSD');
        setPreviewAliases({});
        setPreviewDirection('Any');
        setPreviewSession('Any');
        setSearch('');
        setHistoryStatus('ALL');
        addEvent('Workspace backup', 'Imported ' + imported.connectionProfiles.length + ' local provider profiles and ' + imported.accounts.length + ' account profiles. Destination routes were left disabled; review the local mapping before running a preview.', 'PASS');
      } catch { addEvent('Workspace backup', 'Import rejected: file is not valid JSON.', 'ERROR'); }
    };
    reader.onerror = () => addEvent('Workspace backup', 'Could not read the selected backup file.', 'ERROR');
    reader.readAsText(file);
  };
  const runAdapterCheck = (providerId: string) => {
    try {
      const result = runOfflineConnectionCheck(providerId);
      setConnectionChecks(current => [result, ...current].slice(0, 20));
      addEvent('Offline adapter check', result.providerLabel + ' passed local contract validation. No network or account access occurred.', 'PASS');
    } catch (error) {
      addEvent('Offline adapter check', error instanceof Error ? error.message : 'Adapter check failed.', 'ERROR');
    }
  };
  const runSampleSimulation = () => {
    const result = runLocalSimulation({ profiles: accounts, mapping, paused, requireReview, maxDestinations: maxProfiles });
    setSimulationResult(result);
    setSimulationRunAt(new Date().toLocaleTimeString('en-GB'));
    const total = result.destinations.length;
    addEvent('Simulation preview', `Local sample evaluated across ${total} destination profile(s): ${result.summary.previewReady} preview-ready, ${result.summary.needsReview} held for review, ${result.summary.filtered} filtered, ${result.summary.paused} paused, ${result.summary.blocked} blocked.`, 'INFO');
  };
  const validate = () => {
    const errors = validateWorkspace({ profiles: accounts, mapping, maxDestinations: maxProfiles, dailyLimit });
    addEvent('Validation', errors.length ? errors.join(' ') : 'All local configuration checks passed.', errors.length ? 'REVIEW' : 'PASS');
  };
  const addAccount = () => {
    const trimmedName = newName.trim();
    if (!trimmedName || trimmedName.length > 40) return;
    if (accounts.length >= 50) { addEvent('Account profile', 'The local workspace profile limit of 50 has been reached.', 'REVIEW'); return; }
    if (accounts.some(account => account.name.toLowerCase() === trimmedName.toLowerCase())) {
      addEvent('Account profile', 'A profile with that name already exists.', 'REVIEW');
      return;
    }
    const id = createLocalId(newRole === 'Source' ? 'SRC' : 'DST');
    setAccounts(list => [...list, { id, name: newName.trim(), role: newRole, venue: 'Local demo profile', balance: 10000, status: 'Ready' }]);
    if (newRole === 'Destination') setMapping(current => updateDestinationMapping(current, id, true));
    addEvent('Account profile', newRole + ' profile ' + newName.trim() + ' added to local workspace');
    setNewName(''); setShowAdd(false);
  };
  const startEditAccount = (account: Account) => {
    setEditingAccountId(account.id);
    setEditName(account.name);
    setEditVenue(account.venue);
    setEditBalance(String(account.balance));
    setEditRole(account.role);
    setShowAdd(false);
  };
  const saveAccountEdit = () => {
    const current = accounts.find(account => account.id === editingAccountId);
    const name = editName.trim();
    const venue = editVenue.trim();
    const balance = Number(editBalance);
    if (!current || !name || name.length > 40 || !venue || venue.length > 80 || !Number.isFinite(balance) || balance < 0) {
      addEvent('Account profile', 'Check the profile name, venue and non-negative reference balance.', 'REVIEW');
      return;
    }
    if (accounts.some(account => account.id !== current.id && account.name.toLowerCase() === name.toLowerCase())) {
      addEvent('Account profile', 'A profile with that name already exists.', 'REVIEW');
      return;
    }
    setAccounts(list => list.map(account => account.id === current.id ? { ...account, name, venue, balance, role: editRole } : account));
    if (current.role === 'Destination' && editRole !== 'Destination') setMapping(map => removeDestinationMapping(map, current.id));
    if (current.role !== 'Destination' && editRole === 'Destination') setMapping(map => updateDestinationMapping(map, current.id, true));
    addEvent('Account profile', current.name + ' profile details updated.');
    setEditingAccountId(null);
  };
  const toggleAccount = (id: string) => {
    const account = accounts.find(item => item.id === id);
    if (!account) return;
    const nextStatus = account.status === 'Ready' ? 'Paused' : 'Ready';
    setAccounts(list => list.map(a => a.id === id ? { ...a, status: nextStatus } : a));
    addEvent('Account profile', `${account.name} marked ${nextStatus.toLowerCase()}`);
  };
  const title = nav.find(n => n.id === section)?.label ?? 'Overview';

  return <div className="mevo-copier-app"><div className="copier-shell">
    <aside className="copier-sidebar">
      <Link to="/" className="copier-brand"><b>M</b><span><strong>MEVO QUANT</strong><small>TRADE SYSTEMS</small></span></Link>
      <div className="copier-workspace"><small>ACTIVE WORKSPACE</small><strong>Copier Control Room</strong><span>Local configuration environment</span></div>
      <div className="copier-nav-label">WORKSPACE</div>
      <nav aria-label="Trade-Copier Pro workspace sections">{nav.map(item => { const Icon = item.icon; return <button key={item.id} type="button" aria-current={section === item.id ? 'page' : undefined} className={section === item.id ? 'active' : ''} onClick={() => setSection(item.id)}><Icon size={15}/>{item.label}{section === item.id && <i/>}</button>; })}</nav>
      <div className="copier-sidebar-bottom"><div className="copier-mode"><span/>OFFLINE SIMULATION</div><Link to="/products"><ArrowLeft size={14}/> Back to product catalogue</Link><Link to="/"><ArrowLeft size={14}/> Return to website</Link></div>
    </aside>
    <main className="copier-main">
      <header className="copier-topbar"><div><span>MEVO QUANT</span><ChevronRight size={13}/><b>Mevo Trade-Copier Pro</b><ChevronRight size={13}/><span>{title}</span></div><div><span className="copier-pill"><i/> LOCAL DEMO</span><button type="button" aria-label="Refresh local workspace" title="Refresh local workspace" onClick={() => addEvent('Workspace', 'Local workspace state refreshed')}><RefreshCw size={14}/></button><button type="button" aria-label="Open event history" title="Notifications and event history" onClick={() => setSection('history')}><Bell size={14}/></button></div></header>
      <div className="copier-content">
        <div className="copier-heading"><div><div className="copier-eyebrow">MULTI-ACCOUNT WORKSPACE / CONFIGURATION SUITE</div><h1>{section === 'overview' ? 'Mevo Trade-Copier Pro' : title}</h1><p>Configure and inspect a simulated account topology. No external accounts are connected.</p></div><div className="copier-heading-actions"><button className="copier-button subtle" onClick={validate}><ShieldCheck size={14}/> Validate setup</button><button className="copier-button primary" onClick={() => { setPaused(v => !v); addEvent('Simulation', paused ? 'Simulation state set to ready' : 'Simulation state paused'); }}><Radio size={14}/>{paused ? 'Resume simulation' : 'Pause simulation'}</button></div></div>
        {showNotice && <div className="copier-notice"><CircleHelp size={15}/><span><b>Development environment:</b> all profiles, statuses, monitoring and event records on this page are local demonstration data. The terminal cannot connect to brokers or transmit orders.</span><button aria-label="Dismiss development notice" onClick={() => setShowNotice(false)}> <X size={13}/> </button></div>}
        {section === 'overview' && <>
          <div className="copier-kpis"><article><span>ACCOUNT PROFILES</span><strong>{accounts.length.toString().padStart(2,'0')}</strong><small>{readyCount} marked ready</small><Users/></article><article><span>DESTINATION PROFILES</span><strong>{destinations.length.toString().padStart(2,'0')}</strong><small>Local configuration only</small><GitBranch/></article><article><span>CONFIGURATION CHECKS</span><strong>{events.some(e=>e.type==='Validation'&&e.status==='PASS')?'PASSED':'PENDING'}</strong><small>Run validation to refresh</small><ShieldCheck/></article><article><span>EVENT RECORDS</span><strong>{events.length.toString().padStart(2,'0')}</strong><small>Local workspace history</small><Activity/></article></div>
          <section className="copier-panel copier-simulation-launch"><div><span className="copier-sim-kicker">LOCAL PREVIEW ENGINE</span><h2>Test a sample routing scenario</h2><p>Evaluate the current profile map using fixed demonstration data. This does not send messages or orders.</p></div><button className="copier-button primary" onClick={runSampleSimulation}><Radio size={14}/> Run sample simulation</button></section>
          <div className="copier-grid-main"><section className="copier-panel"><div className="copier-panel-head"><div><h2>Topology overview</h2><p>Source and destination profile map</p></div><button onClick={() => setSection('routing')}>Open routing <ChevronRight size={13}/></button></div><div className="copier-topology"><div className="topology-node source-node"><span>SOURCE PROFILE</span><strong>{accounts.find(a=>a.role==='Source')?.name ?? 'Not configured'}</strong><small>{accounts.find(a=>a.role==='Source')?.id ?? 'Add a source profile'}</small></div><div className="topology-lines"><span/><ArrowLeftRight size={17}/><span/></div><div className="topology-targets">{destinations.slice(0,4).map(a=><div className="topology-node" key={a.id}><span>DESTINATION</span><strong>{a.name}</strong><small>{a.id} · {a.status}</small></div>)}{!destinations.length&&<div className="topology-empty">No destination profiles configured.</div>}</div></div><div className="copier-panel-foot"><span><i className="dot-green"/> Profile ready</span><span><i className="dot-muted"/> Paused profile</span><span>Visual topology only</span></div></section>
          <section className="copier-panel"><div className="copier-panel-head"><div><h2>System health</h2><p>Local workspace checks</p></div><Activity size={16}/></div><div className="copier-health"><div><span>Workspace engine</span><b className="good">● Available</b></div><div><span>External connection</span><b className="muted">● Disabled</b></div><div><span>Routing configuration</span><b className="good">● Editable</b></div><div><span>Order transmission</span><b className="muted">● Unavailable</b></div></div><div className="copier-health-note">Latency and connection indicators are intentionally not simulated as live network measurements.</div></section></div>
          <section className="copier-panel"><div className="copier-panel-head"><div><h2>Recent workspace events</h2><p>Latest local configuration activity</p></div><button onClick={() => setSection('history')}>View history <ChevronRight size={13}/></button></div><EventTable events={events.slice(0,4)}/></section>
        </>}
        {section === 'accounts' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Account profiles</h2><p>Create named demo profiles and assign a topology role.</p></div><button className="copier-button primary" onClick={() => setShowAdd(v=>!v)}><Plus size={14}/> Add profile</button></div>{showAdd&&<div className="copier-add-form"><input value={newName} maxLength={40} onChange={e=>setNewName(e.target.value)} placeholder="Profile name" aria-label="Profile name"/><select value={newRole} onChange={e=>setNewRole(e.target.value as 'Source'|'Destination')}><option>Destination</option><option>Source</option></select><button className="copier-button primary" onClick={addAccount} disabled={!newName.trim()}>Create profile</button><button className="copier-icon-button" onClick={()=>setShowAdd(false)}><X size={15}/></button></div>}{editingAccountId&&<div className="copier-edit-form"><div className="copier-edit-title"><b>Edit profile</b><span>Saved only in this browser workspace.</span></div><label>Profile name<input value={editName} maxLength={40} onChange={e=>setEditName(e.target.value)}/></label><label>Demo venue<input value={editVenue} maxLength={80} onChange={e=>setEditVenue(e.target.value)}/></label><label>Reference balance (USD)<input type="number" min="0" step="100" value={editBalance} onChange={e=>setEditBalance(e.target.value)}/></label><label>Topology role<select value={editRole} onChange={e=>setEditRole(e.target.value as 'Source'|'Destination')}><option>Destination</option><option>Source</option></select></label><div className="copier-edit-actions"><button className="copier-button primary" onClick={saveAccountEdit}>Save changes</button><button className="copier-button subtle" onClick={()=>setEditingAccountId(null)}>Cancel</button></div></div>}<div className="copier-table-wrap" role="region" aria-label="Scrollable data table" tabIndex={0}><table><thead><tr><th>PROFILE</th><th>ID</th><th>ROLE</th><th>DEMO VENUE</th><th>LOCAL PROVIDER PROFILE</th><th>ASSIGNMENT CHECK</th><th>REFERENCE BALANCE</th><th>STATE</th><th/></tr></thead><tbody>{accounts.map(a=>{const assignment=evaluateProfileAssignment(a,connectionProfiles);return <tr key={a.id}><td><b>{a.name}</b></td><td className="mono">{a.id}</td><td><span className={'role-tag '+a.role.toLowerCase()}>{a.role}</span></td><td>{a.venue}</td><td><select className="copier-assignment-select" aria-label={'Local provider profile for '+a.name} value={a.connectionProfileId ?? ''} onChange={event=>assignConnectionProfile(a.id,event.target.value)}><option value="">Not assigned</option>{connectionProfiles.map(profile=><option key={profile.id} value={profile.id}>{profile.name} · {profile.environment}</option>)}</select></td><td><small className={'copier-assignment-status '+assignment.status.toLowerCase()} title={assignment.message}>{assignment.status}</small></td><td className="mono">{a.balance.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})}</td><td><span className={'state-tag '+a.status.toLowerCase()}>{a.status}</span></td><td className="copier-account-actions"><button className="copier-text-button" onClick={()=>startEditAccount(a)}><Pencil size={12}/> Edit</button><button className="copier-text-button" onClick={()=>toggleAccount(a.id)}>{a.status==='Ready'?'Pause':'Set ready'}</button><button className="copier-icon-button" aria-label={'Remove '+a.name} onClick={()=>{if(!window.confirm('Remove the local profile '+a.name+'? Its destination mapping will also be cleared.'))return;if(editingAccountId===a.id)setEditingAccountId(null);setAccounts(list=>list.filter(x=>x.id!==a.id));setMapping(current=>removeDestinationMapping(current,a.id));addEvent('Account profile',a.name+' removed');}}><Trash2 size={14}/></button></td></tr>})}</tbody></table></div><div className="copier-inline-note">Assignment checks compare local labels only; they do not verify a provider connection. Balances and venue labels are fictional reference values, not account data.</div></section>}
        {section === 'routing' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Routing matrix</h2><p>Review the intended source-to-destination relationships.</p></div><span className="copier-readonly">CONFIGURATION PREVIEW</span></div><div className="copier-route-list">{accounts.filter(a=>a.role==='Source').map(source=><div className="copier-route-row" key={source.id}><div className="route-source"><small>SOURCE</small><b>{source.name}</b><span>{source.id}</span></div><div className="route-connector"><span/><ArrowLeftRight size={16}/><span/></div><div className="route-destinations">{destinations.map(dest=><label key={dest.id}><input type="checkbox" checked={mapping[dest.id] ?? false} disabled={dest.status !== 'Ready'} onChange={e=>{setMapping(current=>updateDestinationMapping(current,dest.id,e.target.checked));addEvent('Routing matrix',`${dest.name} mapping preview ${e.target.checked?'enabled':'disabled'}`);}}/><span><b>{dest.name}</b><small>{dest.id} · {dest.status}</small></span></label>)}</div></div>)}</div><div className="copier-routing-preview">
  <div className="copier-routing-preview-head"><div><span className="copier-sim-kicker">ADVANCED PREVIEW</span><h3>Symbol aliases & display filters</h3><p>Inspect fictional symbol labels and sample filters per destination.</p></div><span className="copier-readonly">LOCAL ONLY</span></div>
  <div className="copier-routing-controls">
    <label>Illustrative source symbol<input value={previewSymbol} maxLength={20} onChange={event=>setPreviewSymbol(event.target.value.toUpperCase())} aria-label="Illustrative source symbol"/></label>
    <label>Direction display filter<select value={previewDirection} onChange={event=>setPreviewDirection(event.target.value as PreviewDirection)}><option>Any</option><option>Long</option><option>Short</option></select></label>
    <label>Session display filter<select value={previewSession} onChange={event=>setPreviewSession(event.target.value as PreviewSession)}><option>Any</option><option>London</option><option>New York</option><option>Asia</option></select></label>
  </div>
  <div className="copier-routing-preview-table" role="region" aria-label="Scrollable routing preview table" tabIndex={0}><table><thead><tr><th>DESTINATION</th><th>DEMO SYMBOL ALIAS</th><th>PREVIEW RESULT</th><th>EXPLANATION</th></tr></thead><tbody>{routingPreview.rows.map(row=><tr key={row.destinationId}><td><b>{row.destinationName}</b><small className="copier-cell-sub">{row.destinationId}</small></td><td><input className="copier-alias-input" value={previewAliases[row.destinationId] ?? previewSymbol} maxLength={20} aria-label={'Demo alias for '+row.destinationName} onChange={event=>setPreviewAliases(current=>({...current,[row.destinationId]:event.target.value.toUpperCase()}))}/></td><td><span className={'event-status '+(row.state==='PREVIEW'?'pass':row.state==='INVALID'?'review':'info')}>{row.state}</span></td><td>{row.reason}</td></tr>)}{!routingPreview.rows.length&&<tr><td colSpan={4} className="copier-empty">Add a destination profile to inspect alias previews.</td></tr>}</tbody></table></div>
  <div className="copier-preview-conflicts"><b>{routingPreview.conflicts.length ? 'Preview conflicts detected' : 'No preview conflicts detected'}</b>{routingPreview.conflicts.length ? <ul>{routingPreview.conflicts.map((conflict,index)=><li key={index}>{conflict}</li>)}</ul> : <span>Alias labels are unique and pass the local format check.</span>}</div>
  <div className="copier-inline-note">The sample is fixed to LONG / LONDON for display. Direction and session controls only filter this illustration; aliases are labels, not conversion or execution instructions.</div>
</div><div className="copier-inline-note">Selecting a destination changes only the visual mapping preview. No messages or trades are sent.</div></section>}
        {section === 'connections' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Connection hub</h2><p>Provider adapter contracts · local profile registry · no external sessions.</p></div><span className="copier-readonly">OFFLINE LOCK</span></div>
          <div className="copier-connection-banner"><b>Offline development environment</b><span>Network access, credentials, account data and order transmission are disabled by policy. Provider profiles below are descriptive local metadata only; they cannot sign in or connect to a provider.</span></div>
          <div className="copier-workspace-tools"><div><b>Workspace configuration</b><span>Export or restore local demo metadata. No credentials, endpoints or provider sessions are included.</span></div><div><button className="copier-button subtle" onClick={exportConnectionWorkspace}>Export workspace</button><label className="copier-button subtle copier-import-label">Import backup<input aria-label="Choose a workspace backup JSON file" type="file" accept="application/json,.json" onChange={event=>{const file=event.target.files?.[0];if(file)importConnectionWorkspace(file);event.currentTarget.value='';}}/></label></div></div>
          <div className="copier-assignment-overview"><div><b>Profile assignment overview</b><span>Local account-to-provider metadata compatibility checks.</span></div><div className="copier-assignment-metrics">{(() => { const states = accounts.map(account => evaluateProfileAssignment(account, connectionProfiles)); return <><span><strong>{states.filter(state=>state.status==='COMPATIBLE').length}</strong> Compatible</span><span><strong>{states.filter(state=>state.status==='UNASSIGNED').length}</strong> Unassigned</span><span><strong>{states.filter(state=>state.status==='MISSING').length}</strong> Missing</span><span><strong>{states.filter(state=>state.status==='REVIEW').length}</strong> Review</span></>; })()}</div></div>
          <div className="copier-assignment-audit"><b>Assignment and configuration audit</b><span>Profile changes and backup actions are recorded in the existing local event history.</span><button className="copier-text-button" onClick={()=>setSection('history')}>Open event history <ChevronRight size={12}/></button></div>
          <div className="copier-profile-manager">
            <div className="copier-profile-manager-head"><div><h3>{editingConnectionProfileId ? 'Edit provider profile' : 'Create provider profile'}</h3><p>Saved in this browser · maximum 30 profiles · no credentials or endpoints.</p></div><span className="copier-readonly">{connectionProfiles.length} / 30 PROFILES</span></div>
            <div className="copier-profile-form">
              <label>Profile name<input value={profileName} maxLength={48} onChange={event=>setProfileName(event.target.value)} placeholder="e.g. MT5 London Demo"/></label>
              <label>Adapter type<select value={profileAdapter} onChange={event=>setProfileAdapter(event.target.value)}>{OFFLINE_CONNECTION_ADAPTERS.map(adapter=><option key={adapter.id} value={adapter.id}>{adapter.label}</option>)}</select></label>
              <label>Environment<select value={profileEnvironment} onChange={event=>setProfileEnvironment(event.target.value as 'DEMO'|'SANDBOX')}><option value="DEMO">Demo</option><option value="SANDBOX">Sandbox</option></select></label>
              <label className="copier-profile-mappings">Symbol labels <small>Optional aliases in SOURCE=DEMO_ALIAS format, one per line.</small><textarea value={profileMappings} rows={3} maxLength={1000} onChange={event=>setProfileMappings(event.target.value)} placeholder={'EURUSD=EURUSD.DEMO\\nXAUUSD=GOLD'}/></label>
              {profileErrors.length>0&&<div className="copier-profile-errors" role="alert">{profileErrors.map((error,index)=><span key={index}>{error}</span>)}</div>}
              <div className="copier-profile-form-actions"><button className="copier-button primary" onClick={saveConnectionProfile}><Check size={13}/>{editingConnectionProfileId?'Save profile':'Create local profile'}</button>{editingConnectionProfileId&&<button className="copier-button subtle" onClick={resetConnectionProfileForm}>Cancel edit</button>}</div>
            </div>
            <div className="copier-profile-list">{connectionProfiles.map(profile=><article className="copier-profile-item" key={profile.id}><div className="copier-profile-item-main"><div><b>{profile.name}</b><span>{OFFLINE_CONNECTION_ADAPTERS.find(adapter=>adapter.id===profile.adapterId)?.label ?? profile.adapterId} · {profile.environment}</span></div><span className="copier-readonly">LOCAL METADATA</span></div><div className="copier-profile-symbols">{Object.entries(profile.symbolLabels).map(([source,alias])=><code key={source}>{source} → {alias}</code>)}{!Object.keys(profile.symbolLabels).length&&<span>No symbol labels configured.</span>}</div><div className="copier-profile-item-foot"><small>Updated {new Date(profile.updatedAt).toLocaleString('en-GB')}</small><div><button className="copier-text-button" onClick={()=>editConnectionProfile(profile)}><Pencil size={12}/> Edit</button><button className="copier-text-button danger" onClick={()=>removeConnectionProfile(profile)}><Trash2 size={12}/> Remove</button></div></div></article>)}{!connectionProfiles.length&&<div className="copier-empty copier-profile-empty">No provider profiles created yet. Add a local demo or sandbox profile above.</div>}</div>
          </div>
          <div className="copier-connection-grid">{OFFLINE_CONNECTION_ADAPTERS.map(adapter=><article className="copier-connection-card" key={adapter.id}><div className="copier-connection-card-head"><span className="copier-connection-icon"><Radio size={16}/></span><span className="copier-readonly">LOCAL ADAPTER</span></div><h3>{adapter.label}</h3><p>{adapter.description}</p><ul>{adapter.capabilities.map(capability=><li key={capability}>{capability}</li>)}</ul><button className="copier-button primary" onClick={()=>runAdapterCheck(adapter.id)}><Check size={13}/> Run local contract check</button></article>)}</div>
          <div className="copier-connection-policy"><h3>Enforced capability boundary</h3><div><span>Network requests</span><b>0 · BLOCKED</b></div><div><span>Credential fields</span><b>NOT IMPLEMENTED</b></div><div><span>Account data access</span><b>BLOCKED</b></div><div><span>Order channel</span><b>NOT AVAILABLE</b></div></div>
          <div className="copier-panel-head copier-connection-history-head"><div><h2>Adapter check history</h2><p>Sanitized local diagnostics saved in this browser.</p></div><span className="copier-readonly">{connectionChecks.length} CHECKS</span></div><div className="copier-table-wrap"><table><thead><tr><th>CHECKED AT</th><th>PROVIDER</th><th>RESULT</th><th>TRANSPORT</th><th>NETWORK</th></tr></thead><tbody>{connectionChecks.map(check=><tr key={check.id}><td className="mono">{new Date(check.checkedAt).toLocaleTimeString('en-GB')}</td><td>{check.providerLabel}</td><td><span className="event-status pass">SIMULATED ONLY</span></td><td>{check.transport}</td><td>{check.networkRequests} requests</td></tr>)}{!connectionChecks.length&&<tr><td colSpan={5} className="copier-empty">No adapter checks run in this session.</td></tr>}</tbody></table></div><div className="copier-inline-note">A successful local check is not a provider connection, authentication result, account-health check or permission to transmit orders.</div></section>}
        {section === 'simulation' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Simulation lab</h2><p>Deterministic local scenario · no external connection · no transmission.</p></div><span className="copier-readonly">OFFLINE ONLY</span></div><div className="copier-sim-intro"><div><span className="copier-sim-kicker">SAMPLE EVENT</span><h3>EURUSD · upward scenario</h3><p>One illustrative reference unit is evaluated against your current source, destination status and mapping preferences.</p></div><button className="copier-button primary" onClick={runSampleSimulation}><Radio size={14}/> Run simulation</button></div>{simulationResult ? <><div className="copier-sim-summary"><article><b>{simulationResult.summary.previewReady}</b><span>Preview ready</span></article><article><b>{simulationResult.summary.needsReview}</b><span>Needs review</span></article><article><b>{simulationResult.summary.filtered}</b><span>Filtered</span></article><article><b>{simulationResult.summary.paused + simulationResult.summary.blocked}</b><span>Paused / blocked</span></article></div><div className="copier-sim-meta">Run {simulationRunAt} · {simulationResult.sampleId} · Source: {simulationResult.sourceName} · {simulationResult.referenceUnits} illustrative unit</div><div className="copier-table-wrap"><table><thead><tr><th>DESTINATION PROFILE</th><th>PROFILE ID</th><th>SIMULATED DECISION</th><th>REASON</th></tr></thead><tbody>{simulationResult.destinations.map(row=><tr key={row.destinationId}><td><b>{row.destinationName}</b></td><td className="mono">{row.destinationId}</td><td><span className={'event-status '+(row.decision==='PREVIEW READY'?'pass':row.decision==='NEEDS REVIEW'?'review':'info')}>{row.decision}</span></td><td>{row.explanation}</td></tr>)}{!simulationResult.destinations.length&&<tr><td colSpan={4} className="copier-empty">Add a destination profile to run this scenario.</td></tr>}</tbody></table></div></> : <div className="copier-sim-empty"><Cpu size={22}/><b>No simulation run yet</b><span>Run the sample scenario to see a destination-by-destination preview.</span></div>}<div className="copier-inline-note">All outcomes are generated locally from the current demo configuration. “Preview ready” is not an execution status and does not indicate a live connection.</div></section>}
        {section === 'controls' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Configuration guardrails</h2><p>Set local validation thresholds for the demo topology.</p></div><ShieldCheck size={18}/></div><div className="copier-control-grid"><label><span>Maximum daily reference threshold (%)</span><input type="number" min=".1" max="5" step=".1" value={dailyLimit} onChange={e=>setDailyLimit(Number(e.target.value))}/><small>Validation range: 0.1%–5%. This does not monitor or control a live account.</small></label><label><span>Maximum destination profiles</span><select value={maxProfiles} onChange={e=>setMaxProfiles(Number(e.target.value))}><option value={1}>1 profile</option><option value={3}>3 profiles</option><option value={5}>5 profiles</option><option value={10}>10 profiles</option></select><small>Local topology capacity check.</small></label></div><div className="copier-setting-row"><div><b>Require manual review flag</b><small>Mark the workspace as requiring review before a hypothetical future integration.</small></div><button className={'copier-switch '+(requireReview?'on':'')} onClick={()=>setRequireReview(v=>!v)} aria-pressed={requireReview}><i/></button></div><div className="copier-setting-row"><div><b>Pause simulation by default</b><small>Pause/resume affects only the local demo status.</small></div><button className={'copier-switch '+(paused?'on':'')} onClick={()=>setPaused(v=>!v)} aria-pressed={paused}><i/></button></div><div className="copier-actions"><button className="copier-button primary" onClick={validate}><Check size={14}/> Validate configuration</button><button className="copier-button subtle" onClick={()=>{setDailyLimit(2);setMaxProfiles(3);setRequireReview(true);addEvent('Risk controls','Guardrail values restored to defaults');}}>Reset defaults</button></div></section>}
        {section === 'monitoring' && <><div className="copier-kpis"><article><span>EVENTS RECORDED</span><strong>{eventCounts.total.toString().padStart(2,'0')}</strong><small>Local browser history</small><Activity/></article><article><span>VALIDATION PASSES</span><strong>{eventCounts.pass.toString().padStart(2,'0')}</strong><small>Recorded PASS events</small><ShieldCheck/></article><article><span>REVIEW FLAGS</span><strong>{eventCounts.review.toString().padStart(2,'0')}</strong><small>Require local attention</small><CircleHelp/></article><article><span>ERROR EVENTS</span><strong>{eventCounts.errors.toString().padStart(2,'0')}</strong><small>Recorded error status</small><Bell/></article></div><div className="copier-grid-main"><section className="copier-panel"><div className="copier-panel-head"><div><h2>Workspace monitor</h2><p>Local application state, not network telemetry.</p></div><Activity size={16}/></div><div className="copier-health"><div><span>Local UI</span><b className="good">● Running</b></div><div><span>Demo profile registry</span><b className="good">● {accounts.length} profiles</b></div><div><span>Ready profiles</span><b className="good">● {readyCount} ready</b></div><div><span>External broker bridge</span><b className="muted">● Not connected</b></div><div><span>Copy engine</span><b className="muted">● Disabled</b></div><div><span>Simulation mode</span><b className={paused?'muted':'good'}>● {paused?'Paused':'Ready'}</b></div></div></section><section className="copier-panel"><div className="copier-panel-head"><div><h2>Diagnostics</h2><p>Workspace-level checks</p></div><Cpu size={16}/></div><div className="copier-diagnostic"><Gauge/><div><b>Network latency</b><span>Not measured — no network connection is used.</span></div></div><div className="copier-diagnostic"><Radio/><div><b>Message queue</b><span>Inactive — no copier messages are generated.</span></div></div><div className="copier-diagnostic"><SlidersHorizontal/><div><b>Configuration</b><span>{readyCount} profiles currently marked ready.</span></div></div><div className="copier-health-note">All diagnostics describe this browser workspace. No remote service or external account is monitored.</div></section></div><section className="copier-panel"><div className="copier-panel-head"><div><h2>Latest activity</h2><p>Most recent local events</p></div><button onClick={()=>setSection('history')}>Open event history <ChevronRight size={13}/></button></div><EventTable events={events.slice(0,5)}/></section></>}
        {section === 'history' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Event history</h2><p>Searchable local workspace actions and validation results.</p></div><button className="copier-button subtle" onClick={()=>{if(!window.confirm('Clear all local event history? This cannot be undone.'))return;setEvents([]);setNotice('Local event history cleared');setShowNotice(true);}}><Trash2 size={13}/> Clear history</button></div><div className="copier-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search events, details or status..."/><select aria-label="Filter event status" value={historyStatus} onChange={e=>setHistoryStatus(e.target.value as typeof historyStatus)}><option value="ALL">All statuses</option><option value="INFO">Info</option><option value="PASS">Pass</option><option value="REVIEW">Review</option><option value="ERROR">Error</option></select></div><div className="copier-history-summary"><span>{filteredEvents.length} shown</span><span>{eventCounts.pass} passed</span><span>{eventCounts.review} need review</span><span>{eventCounts.errors} errors</span></div><EventTable events={filteredEvents}/></section>}
        {section === 'settings' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Workspace settings</h2><p>Local presentation and environment preferences.</p></div><Settings2 size={17}/></div><div className="copier-setting-row"><div><b>Environment</b><small>Offline development preview</small></div><span className="copier-readonly">LOCKED · LOCAL</span></div><div className="copier-setting-row"><div><b>External integrations</b><small>Broker bridges, remote accounts and order transmission are not available in this build.</small></div><span className="copier-readonly">DISABLED</span></div><div className="copier-setting-row"><div><b>Data handling</b><small>Demo profiles, routing and preferences are saved locally in this browser on this device. Clearing browser storage removes them.</small></div><span className="copier-readonly">LOCAL STORAGE</span></div><div className="copier-actions"><button className="copier-button subtle" onClick={()=>setShowResetConfirm(true)}>Reset demo workspace</button></div></section>}
        {showResetConfirm && <div className="copier-confirm-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setShowResetConfirm(false);}}>
          <section className="copier-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="copier-reset-title" aria-describedby="copier-reset-description">
            <span className="copier-confirm-eyebrow">LOCAL WORKSPACE ACTION</span>
            <h2 id="copier-reset-title">Reset demo workspace?</h2>
            <p id="copier-reset-description">This restores the original fictional profiles and clears local provider profiles, assignments, adapter checks, event history, simulation results, filters and unsaved form values on this device. This cannot be undone.</p>
            <div className="copier-confirm-actions">
              <button type="button" className="copier-button subtle" onClick={()=>setShowResetConfirm(false)}>Cancel</button>
              <button type="button" className="copier-button danger" onClick={resetDemoWorkspace}>Reset workspace</button>
            </div>
          </section>
        </div>}
        <footer className="copier-footer"><span>MEVO QUANT · TRADE COPIER TERMINAL</span><span>{notice}</span><span>OFFLINE DEMONSTRATION · NO BROKER CONNECTION</span></footer>
      </div>
    </main>
  </div></div>;
}

function EventTable({ events }: { events: EventRow[] }) {
  return <div className="copier-table-wrap"><table><thead><tr><th>TIME</th><th>EVENT TYPE</th><th>DETAIL</th><th>RESULT</th></tr></thead><tbody>{events.map(e=><tr key={e.id}><td className="mono">{e.time}</td><td>{e.type}</td><td>{e.detail}</td><td><span className={'event-status '+e.status.toLowerCase()}>{e.status}</span></td></tr>)}{!events.length&&<tr><td colSpan={4} className="copier-empty">No matching events.</td></tr>}</tbody></table></div>;
}
