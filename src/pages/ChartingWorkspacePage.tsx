import { ArrowLeft, CalendarDays, ChartCandlestick, CircleHelp, Layers3, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../charting/styles/charting-theme.css';

export function ChartingWorkspacePage() {
  return (
    <div className="mevo-charting-app">
      <div className="mevo-charting-shell">
        <aside className="mevo-charting-sidebar" aria-label="Charting workspace navigation">
          <div className="mevo-charting-brand">
            <div className="mevo-charting-mark" aria-hidden="true">M</div>
            <div>
              <div className="mevo-charting-brand-name">MEVO QUANT</div>
              <div className="mevo-charting-brand-sub">Charting terminal</div>
            </div>
          </div>

          <div className="mevo-charting-workspace-chip">
            <div className="mevo-charting-eyebrow">Workspace</div>
            <div style={{ marginTop: 6, fontSize: 13, fontWeight: 700 }}>Charting Studio</div>
            <div style={{ marginTop: 4, color: 'var(--chart-muted)', fontSize: 10 }}>Personal research workspace</div>
          </div>

          <nav>
            <div className="mevo-charting-nav-title">Workspace</div>
            <div className="mevo-charting-sidebar-nav">
              <div className="mevo-charting-nav-item is-active" aria-current="page">
                <ChartCandlestick size={15} /> Chart workspace
              </div>
              <div className="mevo-charting-nav-item is-muted" aria-disabled="true">
                <CalendarDays size={15} /> News Calendar
              </div>
              <div className="mevo-charting-nav-item is-muted" aria-disabled="true">
                <Layers3 size={15} /> Saved layouts
              </div>
            </div>
          </nav>

          <Link className="mevo-charting-return" to="/products">
            <ArrowLeft size={15} /> Back to MEVO products
          </Link>
        </aside>

        <main className="mevo-charting-main">
          <header className="mevo-charting-topbar">
            <div className="mevo-charting-topbar-meta">
              <span>MEVO QUANT</span><span>/</span><span style={{ color: '#e8efff' }}>Charting</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span className="mevo-charting-status"><span className="mevo-charting-status-dot" /> Educational demo</span>
              <Link className="mevo-charting-return-top" to="/products">Return to website</Link>
            </div>
          </header>

          <div className="mevo-charting-content">
            <div className="mevo-charting-heading">
              <div>
                <div className="mevo-charting-eyebrow">Market visualisation workspace</div>
                <h1 className="mevo-charting-title">Advanced Charting</h1>
                <p className="mevo-charting-subtitle">A dedicated chart research environment, separate from Strategy Lab and Quant Lab.</p>
              </div>
              <div className="mevo-charting-demo-note">
                Educational preview only · Simulated data · No live market feed or order execution
              </div>
            </div>

            <div className="mevo-charting-grid">
              <section className="mevo-charting-card" aria-labelledby="chart-engine-heading">
                <div className="mevo-charting-card-head">
                  <div>
                    <div className="mevo-charting-card-title" id="chart-engine-heading">Chart workspace</div>
                    <div className="mevo-charting-card-kicker">Chart engine foundation</div>
                  </div>
                  <span className="mevo-charting-eyebrow">Phase 2 integration</span>
                </div>
                <div className="mevo-charting-chart-placeholder">
                  <div className="mevo-charting-placeholder-inner">
                    <div className="mevo-charting-placeholder-icon"><ChartCandlestick size={22} /></div>
                    <h2 className="mevo-charting-placeholder-title">The chart engine is the next build stage</h2>
                    <p className="mevo-charting-placeholder-copy">
                      The terminal shell and navigation are in place. The next phase will integrate the selected chart renderer, then add historical demo candles, timeframes, chart layouts and interactive drawing tools. No chart controls are shown until they work.
                    </p>
                  </div>
                </div>
              </section>

              <aside className="mevo-charting-card" aria-label="Planned workspace modules">
                <div className="mevo-charting-card-head">
                  <div>
                    <div className="mevo-charting-card-title">Workspace modules</div>
                    <div className="mevo-charting-card-kicker">Independent product components</div>
                  </div>
                  <CircleHelp size={15} color="#8494b3" />
                </div>
                <div className="mevo-charting-module-list">
                  <div className="mevo-charting-module">
                    <strong><Sparkles size={13} style={{ display: 'inline', marginRight: 6, color: '#9c65ff' }} />AI Chart Assistant</strong>
                    <span>Educational chart explanations, indicator interpretation and alternative chart scenarios.</span>
                  </div>
                  <div className="mevo-charting-module">
                    <strong><CalendarDays size={13} style={{ display: 'inline', marginRight: 6, color: '#36b9ff' }} />Free News Calendar</strong>
                    <span>Separate free product with event filters, impact labels, timezone support and reminders.</span>
                  </div>
                  <div className="mevo-charting-module">
                    <strong><Layers3 size={13} style={{ display: 'inline', marginRight: 6, color: '#45dfb1' }} />Workspace Manager</strong>
                    <span>Saved chart layouts, watchlists, drawing sets and user preferences.</span>
                  </div>
                </div>
              </aside>
            </div>

            <div className="mevo-charting-bottom-grid">
              <section className="mevo-charting-card mevo-charting-mini-card">
                <div className="mevo-charting-card-title">Chart engine</div>
                <p>Vela open-source core selected for the prototype evaluation. Integration and compatibility checks are next.</p>
              </section>
              <section className="mevo-charting-card mevo-charting-mini-card">
                <div className="mevo-charting-card-title">Visual identity</div>
                <p>Midnight navy, electric blue and amethyst palette retained from the original Charting Terminal reference.</p>
              </section>
              <section className="mevo-charting-card mevo-charting-mini-card">
                <div className="mevo-charting-card-title">Product boundary</div>
                <p>Charting remains independent. Strategy Lab and Quant Lab are not embedded or modified by this workspace.</p>
              </section>
            </div>
          </div>

          <footer className="mevo-charting-footer">
            MEVO QUANT · Charting Terminal · Development preview · All chart data will be clearly labelled as simulated or historical educational data.
          </footer>
        </main>
      </div>
    </div>
  );
}