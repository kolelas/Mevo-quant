import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Clock3, Globe2, Info, Radio, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import './charting-news-calendar.css';

const TIMEZONES = [
  { value: 'local', label: 'Device timezone' },
  { value: 'UTC', label: 'UTC' },
  { value: 'Africa/Johannesburg', label: 'South Africa (SAST)' },
  { value: 'Europe/London', label: 'London' },
  { value: 'America/New_York', label: 'New York' },
];

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function ChartingNewsCalendarPage() {
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [timezone, setTimezone] = useState('local');
  const timezoneLabel = useMemo(
    () => timezone === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Device timezone' : timezone,
    [timezone]
  );
  const formattedDate = useMemo(() => {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    return new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: timezoneLabel }).format(date);
  }, [selectedDate, timezoneLabel]);

  function shiftDate(amount: number) {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const next = new Date(Date.UTC(year, month - 1, day + amount, 12));
    setSelectedDate(dateKey(next));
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
              <p>Review scheduled economic releases and understand their published context. This calendar does not generate trading signals.</p>
            </div>
            <div className="mevo-news-source-state"><span /> DATA SOURCE NOT CONNECTED</div>
          </div>

          <section className="mevo-news-datebar" aria-label="Calendar date and timezone">
            <div className="mevo-news-date-controls">
              <button type="button" aria-label="Previous day" onClick={() => shiftDate(-1)}><ChevronLeft size={17} /></button>
              <label className="mevo-news-date-input"><CalendarDays size={16} /><input type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} /></label>
              <button type="button" aria-label="Next day" onClick={() => shiftDate(1)}><ChevronRight size={17} /></button>
              <strong>{formattedDate}</strong>
            </div>
            <label className="mevo-news-timezone"><Globe2 size={15} /><select value={timezone} onChange={event => setTimezone(event.target.value)}>{TIMEZONES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          </section>

          <section className="mevo-news-metrics" aria-label="Calendar summary">
            <div><span>Scheduled events</span><strong>—</strong><small>Awaiting verified source</small></div>
            <div><span>High impact</span><strong>—</strong><small>Not available</small></div>
            <div><span>Markets covered</span><strong>—</strong><small>Not available</small></div>
            <div><span>Last source update</span><strong>—</strong><small>No provider connected</small></div>
          </section>

          <section className="mevo-news-events">
            <div className="mevo-news-events-head">
              <div><h2>Event schedule</h2><p>Events will appear here after a verified calendar provider is configured.</p></div>
              <button type="button" disabled title="Connect a verified provider before refreshing"><RefreshCw size={14} /> Refresh</button>
            </div>
            <div className="mevo-news-empty">
              <div className="mevo-news-empty-icon"><CalendarDays size={23} /></div>
              <h3>No verified events to display</h3>
              <p>MEVO has not connected an economic-calendar data provider yet. We intentionally show no sample events rather than inventing release times, impact levels, forecasts or actual results.</p>
              <div className="mevo-news-empty-status"><Radio size={14} /> Waiting for a permitted data source</div>
            </div>
          </section>

          <section className="mevo-news-integrity">
            <Info size={17} />
            <div><strong>Data integrity policy</strong><p>When a provider is connected, each event must retain its source, publication timestamp, event timezone and available previous, forecast and actual values. Missing values will remain blank. Display and redistribution permissions must be verified before publishing provider data.</p></div>
          </section>
        </main>
        <footer className="mevo-news-footer">MEVO QUANT · Educational information only · No signals, recommendations or order execution</footer>
      </div>
    </div>
  );
}
