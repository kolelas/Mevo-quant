import { useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Clock3, FileUp, Globe2, Info, Plus, Radio, Search, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import './charting-news-calendar.css';

type Impact = 'high' | 'medium' | 'low';
type CalendarEvent = {
  id: string;
  dateTime: string;
  title: string;
  currency: string;
  country: string;
  impact: Impact;
  source: string;
  notes?: string;
};

const STORAGE_KEY = 'mevo-news-calendar-events-v1';
const TIMEZONES = [
  { value: 'local', label: 'Device timezone' },
  { value: 'UTC', label: 'UTC' },
  { value: 'Africa/Johannesburg', label: 'South Africa (SAST)' },
  { value: 'Europe/London', label: 'London' },
  { value: 'America/New_York', label: 'New York' },
];
const EMPTY_FORM = { dateTime: '', title: '', currency: 'USD', country: 'United States', impact: 'medium' as Impact, notes: '' };

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function eventDateKey(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + '-' + values.month + '-' + values.day;
}
function formatEventTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat('en', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
}
function readEvents(): CalendarEvent[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is CalendarEvent =>
      item && typeof item.id === 'string' && typeof item.dateTime === 'string' &&
      typeof item.title === 'string' && ['high', 'medium', 'low'].includes(item.impact)
    ) : [];
  } catch { return []; }
}
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim()); cell = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
function csvEscape(value: string) {
  return '"' + value.replace(/"/g, '""') + '"';
}

export function ChartingNewsCalendarPage() {
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [timezone, setTimezone] = useState('local');
  const [events, setEvents] = useState<CalendarEvent[]>(readEvents);
  const [impactFilter, setImpactFilter] = useState<'all' | Impact>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState('');
  const [importSummary, setImportSummary] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const timezoneLabel = useMemo(
    () => timezone === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : timezone,
    [timezone]
  );
  const formattedDate = useMemo(() => {
    const [year, month, day] = selectedDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(year, month - 1, day, 12)));
  }, [selectedDate]);
  const visibleEvents = useMemo(() => events
    .filter(event => eventDateKey(event.dateTime, timezoneLabel) === selectedDate)
    .filter(event => impactFilter === 'all' || event.impact === impactFilter)
    .filter(event => !search.trim() || [event.title, event.currency, event.country, event.source].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.dateTime.localeCompare(b.dateTime)), [events, selectedDate, timezoneLabel, impactFilter, search]);
  const dayEvents = events.filter(event => eventDateKey(event.dateTime, timezoneLabel) === selectedDate);
  const counts = {
    all: dayEvents.length,
    high: dayEvents.filter(event => event.impact === 'high').length,
    medium: dayEvents.filter(event => event.impact === 'medium').length,
    low: dayEvents.filter(event => event.impact === 'low').length,
  };

  function save(next: CalendarEvent[]) {
    setEvents(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setNotice('Saved in this browser.'); }
    catch { setNotice('Browser storage is unavailable. Export your calendar to keep a copy.'); }
  }
  function shiftDate(amount: number) {
    const [year, month, day] = selectedDate.split('-').map(Number);
    setSelectedDate(dateKey(new Date(Date.UTC(year, month - 1, day + amount, 12))));
  }
  function addEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const timestamp = new Date(form.dateTime);
    if (!form.title.trim() || !form.dateTime || Number.isNaN(timestamp.getTime())) return;
    const next: CalendarEvent = {
      id: crypto.randomUUID(), dateTime: timestamp.toISOString(), title: form.title.trim(),
      currency: form.currency.trim().toUpperCase(), country: form.country.trim(),
      impact: form.impact, source: 'User entered', notes: form.notes.trim(),
    };
    save([...events, next]);
    setSelectedDate(eventDateKey(next.dateTime, timezoneLabel));
    setForm(EMPTY_FORM);
    setShowForm(false);
  }
  function removeEvent(id: string) {
    save(events.filter(event => event.id !== id));
  }
  async function importCsv(file?: File) {
    if (!file) return;
    const rows = parseCsv(await file.text());
    if (rows.length < 2) { setImportSummary('No event rows found.'); return; }
    const headers = rows[0].map(value => value.toLowerCase());
    const required = ['datetime', 'title', 'impact'];
    if (required.some(header => !headers.includes(header))) {
      setImportSummary('CSV needs datetime, title and impact columns. Optional: currency, country, source, notes.');
      return;
    }
    const index = (key: string) => headers.indexOf(key);
    const imported: CalendarEvent[] = [];
    let skipped = 0;
    rows.slice(1).forEach(row => {
      const rawDate = row[index('datetime')] || '';
      const title = row[index('title')] || '';
      const impact = (row[index('impact')] || '').toLowerCase();
      const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDate);
      const date = new Date(rawDate);
      if (!hasZone || !title || Number.isNaN(date.getTime()) || !['high', 'medium', 'low'].includes(impact)) { skipped++; return; }
      imported.push({
        id: crypto.randomUUID(), dateTime: date.toISOString(), title,
        impact: impact as Impact, currency: row[index('currency')] || '',
        country: row[index('country')] || '', source: row[index('source')] || 'CSV import',
        notes: row[index('notes')] || '',
      });
    });
    if (imported.length) save([...events, ...imported]);
    setImportSummary(imported.length + ' imported' + (skipped ? ', ' + skipped + ' skipped' : '') + '. Imported rows are unverified user-provided data.');
    if (fileInput.current) fileInput.current.value = '';
  }
  function exportCsv() {
    const header = ['datetime', 'title', 'currency', 'country', 'impact', 'source', 'notes'];
    const rows = events.map(event => [event.dateTime, event.title, event.currency, event.country, event.impact, event.source, event.notes || '']);
    const csv = [header, ...rows].map(row => row.map(value => csvEscape(String(value))).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'mevo-news-calendar.csv'; anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mevo-charting-app mevo-news-calendar">
      <div className="mevo-news-shell">
        <header className="mevo-news-topbar">
          <Link to="/charting" className="mevo-news-back"><ArrowLeft size={15} /> Chart workspace</Link>
          <div className="mevo-news-brand"><span className="mevo-news-brand-mark">M</span><span>MEVO QUANT <i>/</i> NEWS CALENDAR</span></div>
          <Link to="/products" className="mevo-news-return">Return to website</Link>
        </header>
        <main className="mevo-news-content">
          <div className="mevo-news-heading">
            <div>
              <div className="mevo-charting-eyebrow">Independent research module</div>
              <h1>Economic News Calendar</h1>
              <p>Organise economic releases, review event context and manage your own calendar imports. No market feed or trading signals are provided.</p>
            </div>
            <div className="mevo-news-source-state"><span /> LOCAL DATA ONLY</div>
          </div>

          <section className="mevo-news-datebar" aria-label="Calendar date and timezone">
            <div className="mevo-news-date-controls">
              <button type="button" aria-label="Previous day" onClick={() => shiftDate(-1)}><ChevronLeft size={17} /></button>
              <label className="mevo-news-date-input"><CalendarDays size={16} /><input aria-label="Selected date" type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} /></label>
              <button type="button" aria-label="Next day" onClick={() => shiftDate(1)}><ChevronRight size={17} /></button>
              <strong>{formattedDate}</strong>
            </div>
            <label className="mevo-news-timezone"><Globe2 size={15} /><select aria-label="Display timezone" value={timezone} onChange={event => setTimezone(event.target.value)}>{TIMEZONES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          </section>

          <section className="mevo-news-metrics" aria-label="Calendar summary">
            <div><span>Events today</span><strong>{counts.all}</strong><small>Saved locally or imported</small></div>
            <div><span>High impact</span><strong>{counts.high}</strong><small>Marked high by the source/user</small></div>
            <div><span>Medium impact</span><strong>{counts.medium}</strong><small>Marked medium by the source/user</small></div>
            <div><span>Low impact</span><strong>{counts.low}</strong><small>Marked low by the source/user</small></div>
          </section>

          <section className="mevo-news-events">
            <div className="mevo-news-events-head">
              <div><h2>Event schedule</h2><p>Times are displayed in {timezoneLabel}. Imported and manually entered events are not independently verified.</p></div>
              <div className="mevo-news-actions">
                <button type="button" onClick={() => setShowForm(value => !value)}><Plus size={14} /> Add event</button>
                <button type="button" onClick={() => fileInput.current?.click()}><FileUp size={14} /> Import CSV</button>
                <button type="button" onClick={exportCsv} disabled={!events.length}><ArrowDownToLine size={14} /> Export</button>
                <input ref={fileInput} className="mevo-news-file-input" type="file" accept=".csv,text/csv" onChange={event => void importCsv(event.target.files?.[0])} />
              </div>
            </div>

            {showForm && <form className="mevo-news-form" onSubmit={addEvent}>
              <div className="mevo-news-form-heading"><strong>Add calendar event</strong><button type="button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={15} /></button></div>
              <label>Event title<input required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Consumer price index" /></label>
              <label>Date and time<input required type="datetime-local" value={form.dateTime} onChange={event => setForm({ ...form, dateTime: event.target.value })} /></label>
              <label>Currency<input maxLength={8} value={form.currency} onChange={event => setForm({ ...form, currency: event.target.value })} /></label>
              <label>Country / region<input value={form.country} onChange={event => setForm({ ...form, country: event.target.value })} /></label>
              <label>Impact<select value={form.impact} onChange={event => setForm({ ...form, impact: event.target.value as Impact })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
              <label className="mevo-news-form-wide">Notes<input value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Optional source context" /></label>
              <div className="mevo-news-form-actions"><button type="button" className="is-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit">Save event</button></div>
            </form>}

            <div className="mevo-news-toolbar">
              <label className="mevo-news-search"><Search size={14} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search events, currency or country" /></label>
              <label className="mevo-news-impact-filter">Impact<select value={impactFilter} onChange={event => setImpactFilter(event.target.value as 'all' | Impact)}><option value="all">All impact</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
            </div>

            {notice && <div className="mevo-news-notice" role="status">{notice}</div>}
            {importSummary && <div className="mevo-news-notice" role="status">{importSummary}</div>}

            {visibleEvents.length ? <div className="mevo-news-event-list">
              {visibleEvents.map(event => <article className="mevo-news-event" key={event.id}>
                <div className="mevo-news-event-time"><Clock3 size={14} /><strong>{formatEventTime(event.dateTime, timezoneLabel)}</strong></div>
                <div className="mevo-news-event-details"><strong>{event.title}</strong><span>{[event.currency, event.country].filter(Boolean).join(' · ') || 'Region not specified'}</span>{event.notes && <small>{event.notes}</small>}</div>
                <span className={'mevo-news-impact is-' + event.impact}>{event.impact}</span>
                <span className="mevo-news-event-source">{event.source || 'User supplied'}</span>
                <button className="mevo-news-delete" type="button" aria-label={'Delete ' + event.title} onClick={() => removeEvent(event.id)}><Trash2 size={14} /></button>
              </article>)}
            </div> : <div className="mevo-news-empty">
              <div className="mevo-news-empty-icon"><CalendarDays size={23} /></div>
              <h3>{dayEvents.length ? 'No events match these filters' : 'No events saved for this date'}</h3>
              <p>Add an event manually or import a CSV file. MEVO does not create sample announcements or invent release times, impact levels or results.</p>
              <div className="mevo-news-empty-status"><Radio size={14} /> Calendar data is stored in this browser only</div>
            </div>}
          </section>

          <section className="mevo-news-integrity">
            <Info size={17} />
            <div><strong>Data integrity and storage</strong><p>Events are user-entered or imported and are not verified by MEVO. CSV imports require datetime values with an explicit UTC offset, plus title and impact columns. Browser storage is local to this device; use Export to keep a portable copy. No live provider is connected, and provider licensing and redistribution permissions must be reviewed before future integration.</p></div>
          </section>
        </main>
        <footer className="mevo-news-footer">MEVO QUANT · Educational information only · No signals, recommendations or order execution</footer>
      </div>
    </div>
  );
}
