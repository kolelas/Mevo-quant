import { Activity, Bell, Plus, Trash2 } from 'lucide-react';
import {
  IndicatorBufferSpec,
  IndicatorKind,
  StrategySpecification,
  TimeframeCode,
} from '../../strategyLab/types';

interface IndicatorBuilderPanelProps {
  spec: StrategySpecification;
  onSpecChange: (nextSpec: StrategySpecification) => void;
}

const SOURCE_KINDS: IndicatorKind[] = ['RSI', 'EMA', 'SMA', 'WMA', 'ATR', 'MACD', 'CCI', 'Stochastic', 'ADX', 'Ichimoku', 'BollingerBands'];
const TIMEFRAMES: TimeframeCode[] = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];

export function IndicatorBuilderPanel({ spec, onSpecChange }: IndicatorBuilderPanelProps) {
  const ib = spec.indicatorBuilder;
  const effectiveSourceKind = spec.indicators[0]?.kind ?? ib.baseSourceKind;
  const primaryTimeframeIndex = TIMEFRAMES.indexOf(spec.primaryTimeframe);
  const availableMtfTimeframes = TIMEFRAMES.filter((timeframe) => TIMEFRAMES.indexOf(timeframe) > primaryTimeframeIndex);

  const updateIb = (patch: Partial<typeof ib>) => {
    onSpecChange({
      ...spec,
      indicatorBuilder: { ...ib, ...patch },
    });
  };

  const updateBuffer = (idx: number, patch: Partial<IndicatorBufferSpec>) => {
    const buffers = ib.buffers.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    updateIb({ buffers });
  };

  const addBuffer = () => {
    if (ib.buffers.length >= 512) return;
    const nextIdx = ib.buffers.length;
    updateIb({
      buffers: [
        ...ib.buffers,
        {
          index: nextIdx,
          name: `SignalBuffer${nextIdx}`,
          plotType: 'LINE',
          colorHex: '#9270D0',
          lineWidth: 2,
          style: 'SOLID',
          formulaExpression: ib.formulaExpression,
        },
      ],
    });
  };

  const removeBuffer = (idx: number) => {
    if (ib.buffers.length <= 1) return;
    const filtered = ib.buffers
      .filter((_, i) => i !== idx)
      .map((b, i) => ({ ...b, index: i }));
    updateIb({ buffers: filtered });
  };

  return (
    <div className="space-y-6">
      {spec.projectType !== 'indicator' && (
        <div className="rounded-xl bg-[#1C1433] border border-[#8755E8]/45 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-white/85">
            This project is currently set to <span className="font-mono text-[#55D8F2]">{spec.projectType}</span>.
            Switch Project Type to <span className="font-mono text-[#AD78FF]">indicator</span> to emit custom MQL5{' '}
            <code className="text-[#55D8F2]">OnCalculate()</code> &amp; <code className="text-[#55D8F2]">SetIndexBuffer()</code> source code.
          </div>
          <button
            type="button"
            onClick={() =>
              onSpecChange({
                ...spec,
                projectType: 'indicator',
              })
            }
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] transition-colors whitespace-nowrap"
          >
            Switch Project to Custom Indicator
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calculation & Formula */}
        <section className="lg:col-span-6 rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#241638]">
            <Activity className="w-4 h-4 text-[#55D8F2]" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-white">
              Custom Indicator Formula &amp; Window
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Base Calculation Source</span>
              <select
                value={effectiveSourceKind}
                onChange={(e) => {
                  const nextKind = e.target.value as IndicatorKind;
                  onSpecChange({
                    ...spec,
                    indicatorBuilder: { ...ib, baseSourceKind: nextKind },
                    indicators: spec.indicators.map((indicator, index) =>
                      index === 0 ? { ...indicator, kind: nextKind, label: nextKind } : indicator
                    ),
                  });
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                {SOURCE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Render Window</span>
              <select
                value={ib.separateWindow ? 'SEPARATE' : 'CHART'}
                onChange={(e) => updateIb({ separateWindow: e.target.value === 'SEPARATE' })}
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                <option value="SEPARATE">Separate Oscillator Window</option>
                <option value="CHART">Main Chart Overlay</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-white/75">
              MQL5 Buffer 0 Formula Expression (available vars: <code>iRSI_Val</code>, <code>FastValue</code>, <code>SlowValue</code>)
            </span>
            <textarea
              rows={3}
              value={ib.formulaExpression}
              onChange={(e) => updateIb({ formulaExpression: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-[#55D8F2] focus:border-[#8755E8] focus:outline-none"
            />
          </label>

          <div className="pt-2 border-t border-[#241638] flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-white/85">
              <input
                type="checkbox"
                checked={ib.mtfEnabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  updateIb({
                    mtfEnabled: enabled,
                    ...(enabled && !availableMtfTimeframes.includes(ib.mtfTimeframe) && availableMtfTimeframes.length > 0
                      ? { mtfTimeframe: availableMtfTimeframes[0] }
                      : {}),
                  });
                }}
                disabled={!ib.mtfEnabled && availableMtfTimeframes.length === 0}
                className="accent-[#8755E8] disabled:opacity-40"
              />
              <span>Enable Multi-Timeframe (MTF) Handle</span>
            </label>

            {ib.mtfEnabled && (
              <label className="flex items-center gap-2 text-xs text-white/75">
                <span>HTF:</span>
                <select
                  value={ib.mtfTimeframe}
                  onChange={(e) => updateIb({ mtfTimeframe: e.target.value as TimeframeCode })}
                  className="px-2.5 py-1 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                >
                  {availableMtfTimeframes.map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {availableMtfTimeframes.length === 0 && (
              <span className="text-[11px] text-amber-300/80">No higher timeframe is available above {spec.primaryTimeframe}.</span>
            )}
          </div>
        </section>

        {/* Alert Triggers */}
        <section className="lg:col-span-6 rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#241638]">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#AD78FF]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Indicator Alert Triggers
              </h2>
            </div>
            <label className="flex items-center gap-2 text-xs text-white/85">
              <input
                type="checkbox"
                checked={ib.alerts.enabled}
                onChange={(e) =>
                  updateIb({ alerts: { ...ib.alerts, enabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
              <span>Alerts Active</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Trigger Condition</span>
              <select
                value={ib.alerts.triggerCondition}
                onChange={(e) =>
                  updateIb({
                    alerts: {
                      ...ib.alerts,
                      triggerCondition: e.target.value as typeof ib.alerts.triggerCondition,
                    },
                  })
                }
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                <option value="CROSS_ZERO">Cross Zero Line</option>
                <option value="THRESHOLD_ABOVE">Cross Above Threshold</option>
                <option value="THRESHOLD_BELOW">Cross Below Threshold</option>
                <option value="BUFFER_CROSS" disabled={ib.buffers.length < 2}>Buffer 0 / Buffer 1 Cross</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Threshold Value</span>
              <input
                type="number"
                step="0.5"
                value={ib.alerts.thresholdValue}
                onChange={(e) =>
                  updateIb({
                    alerts: { ...ib.alerts, thresholdValue: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-white/75">Terminal Alert Message</span>
            <input
              type="text"
              value={ib.alerts.message}
              onChange={(e) =>
                updateIb({ alerts: { ...ib.alerts, message: e.target.value } })
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            />
          </label>
        </section>
      </div>

      {/* Plotted Output Buffers */}
      <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#241638]">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              Indicator Output Buffers &amp; Plot Styles
            </h2>
            <p className="text-xs text-white/55">
              Each buffer maps to an MQL5 <code>SetIndexBuffer()</code> and plot directive.
            </p>
          </div>
          <button
            type="button"
            onClick={addBuffer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Buffer</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-white/55 border-b border-[#241638]">
                <th className="py-2 pr-3 font-mono">#</th>
                <th className="py-2 pr-3">Buffer Name</th>
                <th className="py-2 pr-3">Formula</th>
                <th className="py-2 pr-3">Plot Type</th>
                <th className="py-2 pr-3">Line Style</th>
                <th className="py-2 pr-3">Width</th>
                <th className="py-2 pr-3">Color</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#241638]">
              {ib.buffers.map((buf, idx) => (
                <tr key={`${buf.index}-${idx}`}>
                  <td className="py-2.5 pr-3 font-mono text-[#55D8F2]">{buf.index}</td>
                  <td className="py-2.5 pr-3">
                    <input
                      type="text"
                      aria-label={`Buffer ${idx} name`}
                      value={buf.name}
                      onChange={(e) => updateBuffer(idx, { name: e.target.value })}
                      className="px-2.5 py-1 rounded bg-[#0B0814] border border-[#352252] text-white font-mono"
                    />
                  </td>
                  <td className="py-2.5 pr-3">
                    {idx === 0 ? (
                      <span className="text-white/45">Configured above</span>
                    ) : (
                      <textarea
                        rows={2}
                        aria-label={`Buffer ${idx} formula`}
                        value={buf.formulaExpression ?? ib.formulaExpression}
                        onChange={(e) => updateBuffer(idx, { formulaExpression: e.target.value })}
                        className="min-w-52 px-2 py-1 rounded bg-[#0B0814] border border-[#352252] text-[#55D8F2] font-mono"
                      />
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <select
                      aria-label={`Buffer ${idx} plot type`}
                      value={buf.plotType}
                      onChange={(e) =>
                        updateBuffer(idx, {
                          plotType: e.target.value as IndicatorBufferSpec['plotType'],
                        })
                      }
                      className="px-2.5 py-1 rounded bg-[#0B0814] border border-[#352252] text-white"
                    >
                      <option value="LINE">Line (DRAW_LINE)</option>
                      <option value="HISTOGRAM">Histogram (DRAW_HISTOGRAM)</option>
                      <option value="ARROW">Arrow (DRAW_ARROW)</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-3">
                    <select
                      aria-label={`Buffer ${idx} style`}
                      value={buf.style}
                      onChange={(e) =>
                        updateBuffer(idx, {
                          style: e.target.value as IndicatorBufferSpec['style'],
                        })
                      }
                      className="px-2.5 py-1 rounded bg-[#0B0814] border border-[#352252] text-white"
                    >
                      <option value="SOLID">SOLID</option>
                      <option value="DASH">DASH</option>
                      <option value="DOT">DOT</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-3">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={1}
                      aria-label={`Buffer ${idx} width`}
                      value={buf.lineWidth}
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        if (e.target.value !== '' && Number.isInteger(value) && value >= 1 && value <= 5) {
                          updateBuffer(idx, { lineWidth: value });
                        }
                      }}
                      className="w-16 px-2 py-1 rounded bg-[#0B0814] border border-[#352252] text-white font-mono"
                    />
                  </td>
                  <td className="py-2.5 pr-3">
                    <input
                      type="color"
                      aria-label={`Buffer ${idx} color`}
                      value={buf.colorHex}
                      onChange={(e) => updateBuffer(idx, { colorHex: e.target.value })}
                      className="w-10 h-7 rounded bg-transparent border border-[#352252] cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      disabled={ib.buffers.length <= 1}
                      aria-label={`Remove buffer ${buf.name}`}
                      onClick={() => removeBuffer(idx)}
                      className="inline-flex items-center justify-center p-1.5 rounded text-rose-300 hover:bg-rose-950/60 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
