import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, ArrowLeftRight, Bell, BookOpen, Check, ChevronRight, CircleHelp, Clock3, Cpu, Gauge, GitBranch, LayoutDashboard, Plus, Radio, RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, Trash2, Users, X } from 'lucide-react';
import './trade-copier-terminal.css';
import { removeDestinationMapping, updateDestinationMapping } from '../tradeCopier/routing';

type Section = 'overview' | 'accounts' | 'routing' | 'controls' | 'monitoring' | 'history' | 'settings';
type Account = { id: string; name: string; role: 'Source' | 'Destination'; venue: string; balance: number; status: 'Ready' | 'Paused' };
type EventRow = { id: string; time: string; type: string; detail: string; status: string };

const STORAGE_KEY = 'mevo.trade-copier.workspace.v1';
type WorkspaceSnapshot = {
  accounts: Account[]; events: EventRow[]; dailyLimit: number; maxProfiles: number;
  requireReview: boolean; paused: boolean; mapping: Record<string, boolean>;
};
function loadWorkspace(): Partial<WorkspaceSnapshot> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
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
  { id: 'controls', label: 'Risk controls', icon: ShieldCheck },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'history', label: 'Event history', icon: Clock3 },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export function TradeCopierTerminalPage() {
  const [section, setSection] = useState<Section>('overview');
  const [initialWorkspace] = useState(loadWorkspace);
  const [accounts, setAccounts] = useState<Account[]>(() => Array.isArray(initialWorkspace.accounts) ? initialWorkspace.accounts : initialAccounts);
  const [events, setEvents] = useState<EventRow[]>(() => Array.isArray(initialWorkspace.events) ? initialWorkspace.events : initialEvents);
  const [search, setSearch] = useState('');
  const [dailyLimit, setDailyLimit] = useState(() => Number.isFinite(initialWorkspace.dailyLimit) ? Number(initialWorkspace.dailyLimit) : 2);
  const [maxProfiles, setMaxProfiles] = useState(() => [1, 3, 5, 10].includes(Number(initialWorkspace.maxProfiles)) ? Number(initialWorkspace.maxProfiles) : 3);
  const [requireReview, setRequireReview] = useState(() => typeof initialWorkspace.requireReview === 'boolean' ? initialWorkspace.requireReview : true);
  const [paused, setPaused] = useState(() => typeof initialWorkspace.paused === 'boolean' ? initialWorkspace.paused : false);
  const [mapping, setMapping] = useState<Record<string, boolean>>(() => initialWorkspace.mapping && typeof initialWorkspace.mapping === 'object' ? initialWorkspace.mapping : { 'AC-101': true, 'AC-102': false });
  const [notice, setNotice] = useState('Workspace ready · simulation mode');
  const [showNotice, setShowNotice] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'Source' | 'Destination'>('Destination');

  useEffect(() => {
    try {
      const snapshot: WorkspaceSnapshot = { accounts, events, dailyLimit, maxProfiles, requireReview, paused, mapping };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch { /* Storage may be unavailable; the workspace remains usable for this session. */ }
  }, [accounts, events, dailyLimit, maxProfiles, requireReview, paused, mapping]);

  const addEvent = (type: string, detail: string, status = 'INFO') => {
    setEvents(list => [{ id: createLocalId('EVT'), time: new Date().toLocaleTimeString('en-GB'), type, detail, status }, ...list].slice(0, 100));
    setNotice(detail);
    setShowNotice(true);
  };
  const readyCount = accounts.filter(a => a.status === 'Ready').length;
  const destinations = accounts.filter(a => a.role === 'Destination');
  const filteredEvents = useMemo(() => events.filter(e => (e.type + ' ' + e.detail + ' ' + e.status).toLowerCase().includes(search.toLowerCase())), [events, search]);
  const validate = () => {
    const errors: string[] = [];
    const readySources = accounts.filter(a => a.role === 'Source' && a.status === 'Ready');
    const readyDestinations = destinations.filter(a => a.status === 'Ready');
    if (!readySources.length) errors.push('Add or enable at least one ready source profile.');
    if (!destinations.length) errors.push('Add at least one destination profile.');
    if (destinations.length > maxProfiles) errors.push('Destination count exceeds the configured profile cap.');
    if (!readyDestinations.some(a => mapping[a.id])) errors.push('Enable at least one ready destination in the routing preview.');
    if (!Number.isFinite(dailyLimit) || dailyLimit < 0.1 || dailyLimit > 5) errors.push('Daily limit must be between 0.1% and 5%.');
    addEvent('Validation', errors.length ? errors.join(' ') : 'All local configuration checks passed.', errors.length ? 'REVIEW' : 'PASS');
  };
  const addAccount = () => {
    const trimmedName = newName.trim();
    if (!trimmedName || trimmedName.length > 40) return;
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
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.id} className={section === item.id ? 'active' : ''} onClick={() => setSection(item.id)}><Icon size={15}/>{item.label}{section === item.id && <i/>}</button>; })}</nav>
      <div className="copier-sidebar-bottom"><div className="copier-mode"><span/>OFFLINE SIMULATION</div><Link to="/products/trade-copiers"><ArrowLeft size={14}/> Back to MEVO products</Link><Link to="/"><ArrowLeft size={14}/> Return to website</Link></div>
    </aside>
    <main className="copier-main">
      <header className="copier-topbar"><div><span>MEVO QUANT</span><ChevronRight size={13}/><b>Trade Copier</b><ChevronRight size={13}/><span>{title}</span></div><div><span className="copier-pill"><i/> LOCAL DEMO</span><button title="Refresh local workspace" onClick={() => addEvent('Workspace', 'Local workspace state refreshed')}><RefreshCw size={14}/></button><button title="Notifications" onClick={() => setSection('history')}><Bell size={14}/></button></div></header>
      <div className="copier-content">
        <div className="copier-heading"><div><div className="copier-eyebrow">MULTI-ACCOUNT WORKSPACE / CONFIGURATION SUITE</div><h1>{section === 'overview' ? 'Trade Copier Control Room' : title}</h1><p>Configure and inspect a simulated account topology. No external accounts are connected.</p></div><div className="copier-heading-actions"><button className="copier-button subtle" onClick={validate}><ShieldCheck size={14}/> Validate setup</button><button className="copier-button primary" onClick={() => { setPaused(v => !v); addEvent('Simulation', paused ? 'Simulation state set to ready' : 'Simulation state paused'); }}><Radio size={14}/>{paused ? 'Resume simulation' : 'Pause simulation'}</button></div></div>
        {showNotice && <div className="copier-notice"><CircleHelp size={15}/><span><b>Development environment:</b> all profiles, statuses, monitoring and event records on this page are local demonstration data. The terminal cannot connect to brokers or transmit orders.</span><button aria-label="Dismiss development notice" onClick={() => setShowNotice(false)}> <X size={13}/> </button></div>}
        {section === 'overview' && <>
          <div className="copier-kpis"><article><span>ACCOUNT PROFILES</span><strong>{accounts.length.toString().padStart(2,'0')}</strong><small>{readyCount} marked ready</small><Users/></article><article><span>DESTINATION PROFILES</span><strong>{destinations.length.toString().padStart(2,'0')}</strong><small>Local configuration only</small><GitBranch/></article><article><span>CONFIGURATION CHECKS</span><strong>{events.some(e=>e.type==='Validation'&&e.status==='PASS')?'PASSED':'PENDING'}</strong><small>Run validation to refresh</small><ShieldCheck/></article><article><span>EVENT RECORDS</span><strong>{events.length.toString().padStart(2,'0')}</strong><small>Local workspace history</small><Activity/></article></div>
          <div className="copier-grid-main"><section className="copier-panel"><div className="copier-panel-head"><div><h2>Topology overview</h2><p>Source and destination profile map</p></div><button onClick={() => setSection('routing')}>Open routing <ChevronRight size={13}/></button></div><div className="copier-topology"><div className="topology-node source-node"><span>SOURCE PROFILE</span><strong>{accounts.find(a=>a.role==='Source')?.name ?? 'Not configured'}</strong><small>{accounts.find(a=>a.role==='Source')?.id ?? 'Add a source profile'}</small></div><div className="topology-lines"><span/><ArrowLeftRight size={17}/><span/></div><div className="topology-targets">{destinations.slice(0,4).map(a=><div className="topology-node" key={a.id}><span>DESTINATION</span><strong>{a.name}</strong><small>{a.id} · {a.status}</small></div>)}{!destinations.length&&<div className="topology-empty">No destination profiles configured.</div>}</div></div><div className="copier-panel-foot"><span><i className="dot-green"/> Profile ready</span><span><i className="dot-muted"/> Paused profile</span><span>Visual topology only</span></div></section>
          <section className="copier-panel"><div className="copier-panel-head"><div><h2>System health</h2><p>Local workspace checks</p></div><Activity size={16}/></div><div className="copier-health"><div><span>Workspace engine</span><b className="good">● Available</b></div><div><span>External connection</span><b className="muted">● Disabled</b></div><div><span>Routing configuration</span><b className="good">● Editable</b></div><div><span>Order transmission</span><b className="muted">● Unavailable</b></div></div><div className="copier-health-note">Latency and connection indicators are intentionally not simulated as live network measurements.</div></section></div>
          <section className="copier-panel"><div className="copier-panel-head"><div><h2>Recent workspace events</h2><p>Latest local configuration activity</p></div><button onClick={() => setSection('history')}>View history <ChevronRight size={13}/></button></div><EventTable events={events.slice(0,4)}/></section>
        </>}
        {section === 'accounts' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Account profiles</h2><p>Create named demo profiles and assign a topology role.</p></div><button className="copier-button primary" onClick={() => setShowAdd(v=>!v)}><Plus size={14}/> Add profile</button></div>{showAdd&&<div className="copier-add-form"><input value={newName} maxLength={40} onChange={e=>setNewName(e.target.value)} placeholder="Profile name" aria-label="Profile name"/><select value={newRole} onChange={e=>setNewRole(e.target.value as 'Source'|'Destination')}><option>Destination</option><option>Source</option></select><button className="copier-button primary" onClick={addAccount} disabled={!newName.trim()}>Create profile</button><button className="copier-icon-button" onClick={()=>setShowAdd(false)}><X size={15}/></button></div>}<div className="copier-table-wrap"><table><thead><tr><th>PROFILE</th><th>ID</th><th>ROLE</th><th>DEMO VENUE</th><th>REFERENCE BALANCE</th><th>STATE</th><th/></tr></thead><tbody>{accounts.map(a=><tr key={a.id}><td><b>{a.name}</b></td><td className="mono">{a.id}</td><td><span className={'role-tag '+a.role.toLowerCase()}>{a.role}</span></td><td>{a.venue}</td><td className="mono">{a.balance.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})}</td><td><span className={'state-tag '+a.status.toLowerCase()}>{a.status}</span></td><td><button className="copier-text-button" onClick={()=>toggleAccount(a.id)}>{a.status==='Ready'?'Pause':'Set ready'}</button><button className="copier-icon-button" aria-label={'Remove '+a.name} onClick={()=>{setAccounts(list=>list.filter(x=>x.id!==a.id));setMapping(current=>removeDestinationMapping(current,a.id));addEvent('Account profile',a.name+' removed');}}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div><div className="copier-inline-note">Balances and venue labels are fictional reference values, not account data.</div></section>}
        {section === 'routing' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Routing matrix</h2><p>Review the intended source-to-destination relationships.</p></div><span className="copier-readonly">CONFIGURATION PREVIEW</span></div><div className="copier-route-list">{accounts.filter(a=>a.role==='Source').map(source=><div className="copier-route-row" key={source.id}><div className="route-source"><small>SOURCE</small><b>{source.name}</b><span>{source.id}</span></div><div className="route-connector"><span/><ArrowLeftRight size={16}/><span/></div><div className="route-destinations">{destinations.map(dest=><label key={dest.id}><input type="checkbox" checked={mapping[dest.id] ?? false} disabled={dest.status !== 'Ready'} onChange={e=>{setMapping(current=>updateDestinationMapping(current,dest.id,e.target.checked));addEvent('Routing matrix',`${dest.name} mapping preview ${e.target.checked?'enabled':'disabled'}`);}}/><span><b>{dest.name}</b><small>{dest.id} · {dest.status}</small></span></label>)}</div></div>)}</div><div className="copier-inline-note">Selecting a destination changes only the visual mapping preview. No messages or trades are sent.</div></section>}
        {section === 'controls' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Configuration guardrails</h2><p>Set local validation thresholds for the demo topology.</p></div><ShieldCheck size={18}/></div><div className="copier-control-grid"><label><span>Maximum daily reference threshold (%)</span><input type="number" min=".1" max="5" step=".1" value={dailyLimit} onChange={e=>setDailyLimit(Number(e.target.value))}/><small>Validation range: 0.1%–5%. This does not monitor or control a live account.</small></label><label><span>Maximum destination profiles</span><select value={maxProfiles} onChange={e=>setMaxProfiles(Number(e.target.value))}><option value={1}>1 profile</option><option value={3}>3 profiles</option><option value={5}>5 profiles</option><option value={10}>10 profiles</option></select><small>Local topology capacity check.</small></label></div><div className="copier-setting-row"><div><b>Require manual review flag</b><small>Mark the workspace as requiring review before a hypothetical future integration.</small></div><button className={'copier-switch '+(requireReview?'on':'')} onClick={()=>setRequireReview(v=>!v)} aria-pressed={requireReview}><i/></button></div><div className="copier-setting-row"><div><b>Pause simulation by default</b><small>Pause/resume affects only the local demo status.</small></div><button className={'copier-switch '+(paused?'on':'')} onClick={()=>setPaused(v=>!v)} aria-pressed={paused}><i/></button></div><div className="copier-actions"><button className="copier-button primary" onClick={validate}><Check size={14}/> Validate configuration</button><button className="copier-button subtle" onClick={()=>{setDailyLimit(2);setMaxProfiles(3);setRequireReview(true);addEvent('Risk controls','Guardrail values restored to defaults');}}>Reset defaults</button></div></section>}
        {section === 'monitoring' && <div className="copier-grid-main"><section className="copier-panel"><div className="copier-panel-head"><div><h2>Workspace monitor</h2><p>Local application state, not network telemetry.</p></div><Activity size={16}/></div><div className="copier-health"><div><span>Local UI</span><b className="good">● Running</b></div><div><span>Demo profile registry</span><b className="good">● {accounts.length} profiles</b></div><div><span>External broker bridge</span><b className="muted">● Not connected</b></div><div><span>Copy engine</span><b className="muted">● Disabled</b></div><div><span>Simulation mode</span><b className={paused?'muted':'good'}>● {paused?'Paused':'Ready'}</b></div></div></section><section className="copier-panel"><div className="copier-panel-head"><div><h2>Diagnostics</h2><p>Workspace-level checks</p></div><Cpu size={16}/></div><div className="copier-diagnostic"><Gauge/><div><b>Network latency</b><span>Not measured — no network connection is used.</span></div></div><div className="copier-diagnostic"><Radio/><div><b>Message queue</b><span>Inactive — no copier messages are generated.</span></div></div><div className="copier-diagnostic"><SlidersHorizontal/><div><b>Configuration</b><span>{readyCount} profiles currently marked ready.</span></div></div></section></div>}
        {section === 'history' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Event history</h2><p>Searchable local workspace actions and validation results.</p></div><button className="copier-button subtle" onClick={()=>{setEvents([]);setNotice('Local event history cleared');}}><Trash2 size={13}/> Clear history</button></div><div className="copier-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search events, details or status..."/></div><EventTable events={filteredEvents}/></section>}
        {section === 'settings' && <section className="copier-panel"><div className="copier-panel-head"><div><h2>Workspace settings</h2><p>Local presentation and environment preferences.</p></div><Settings2 size={17}/></div><div className="copier-setting-row"><div><b>Environment</b><small>Offline development preview</small></div><span className="copier-readonly">LOCKED · LOCAL</span></div><div className="copier-setting-row"><div><b>External integrations</b><small>Broker bridges, remote accounts and order transmission are not available in this build.</small></div><span className="copier-readonly">DISABLED</span></div><div className="copier-setting-row"><div><b>Data handling</b><small>Demo profiles, routing and preferences are saved locally in this browser on this device. Clearing browser storage removes them.</small></div><span className="copier-readonly">LOCAL STORAGE</span></div><div className="copier-actions"><button className="copier-button subtle" onClick={()=>{setAccounts(initialAccounts);setEvents(initialEvents);setMapping({'AC-101':true,'AC-102':false});setDailyLimit(2);setMaxProfiles(3);setRequireReview(true);setPaused(false);setShowNotice(true);setShowAdd(false);setNotice('Demo workspace reset to initial state');}}>Reset demo workspace</button></div></section>}
        <footer className="copier-footer"><span>MEVO QUANT · TRADE COPIER TERMINAL</span><span>{notice}</span><span>OFFLINE DEMONSTRATION · NO BROKER CONNECTION</span></footer>
      </div>
    </main>
  </div></div>;
}

function EventTable({ events }: { events: EventRow[] }) {
  return <div className="copier-table-wrap"><table><thead><tr><th>TIME</th><th>EVENT TYPE</th><th>DETAIL</th><th>RESULT</th></tr></thead><tbody>{events.map(e=><tr key={e.id}><td className="mono">{e.time}</td><td>{e.type}</td><td>{e.detail}</td><td><span className={'event-status '+e.status.toLowerCase()}>{e.status}</span></td></tr>)}{!events.length&&<tr><td colSpan={4} className="copier-empty">No matching events.</td></tr>}</tbody></table></div>;
}
