import { ShieldCheck, Sliders, TrendingUp } from 'lucide-react';
import {
  StrategySpecification,
  TimeframeCode,
  TradingDirection,
} from '../../strategyLab/types';

interface EaBuilderPanelProps {
  spec: StrategySpecification;
  onSpecChange: (nextSpec: StrategySpecification) => void;
}

const TIMEFRAMES: TimeframeCode[] = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];

export function EaBuilderPanel({ spec, onSpecChange }: EaBuilderPanelProps) {
  const ea = spec.eaConfig;
  const pm = ea.positionManagement;
  const rm = ea.riskManagement;
  const flt = ea.filters;
  const grid = ea.gridConfig;

  const updateEa = (patch: Partial<typeof ea>) => {
    onSpecChange({
      ...spec,
      eaConfig: { ...ea, ...patch },
    });
  };

  return (
    <div className="space-y-6">
      {/* Execution & Strategy Mode */}
      <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5">
        <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-[#241638]">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-5 h-5 text-[#55D8F2]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Expert Advisor Execution Architecture
              </h2>
              <p className="text-xs text-white/60">
                Changes update the shared Strategy Specification and regenerate MQL5 execution blocks.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[#AD78FF]">Magic #{ea.magicNumber}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/80">Strategy Mode</span>
            <select
              value={ea.strategyMode}
              onChange={(e) => {
                const mode = e.target.value as 'directional' | 'grid';
                updateEa({
                  strategyMode: mode,
                  gridConfig: { ...grid, enabled: mode === 'grid' },
                });
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            >
              <option value="directional">Directional Trend / Pullback</option>
              <option value="grid">Grid Execution Engine</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/80">Trading Direction</span>
            <select
              value={spec.direction}
              onChange={(e) =>
                onSpecChange({ ...spec, direction: e.target.value as TradingDirection })
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            >
              <option value="LONG_ONLY">Long Only (BUY)</option>
              <option value="SHORT_ONLY">Short Only (SELL)</option>
              <option value="BOTH">Bidirectional (BUY & SELL)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/80">Primary Timeframe</span>
            <select
              value={spec.primaryTimeframe}
              onChange={(e) =>
                onSpecChange({ ...spec, primaryTimeframe: e.target.value as TimeframeCode })
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf}>
                  {tf}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/80">Magic Number</span>
            <input
              type="number"
              value={ea.magicNumber}
              onChange={(e) => updateEa({ magicNumber: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-white/80">Trade Symbols (comma-separated)</span>
            <input
              type="text"
              value={spec.symbols.join(', ')}
              onChange={(e) => {
                const symbols = e.target.value
                  .split(',')
                  .map((s) => s.trim().toUpperCase())
                  .filter(Boolean);
                onSpecChange({ ...spec, symbols: symbols.length ? symbols : ['EURUSD'] });
              }}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
            />
          </label>

          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2 text-xs text-white/85">
              <input
                type="checkbox"
                checked={ea.requireEntryConfirmation}
                onChange={(e) => updateEa({ requireEntryConfirmation: e.target.checked })}
                className="accent-[#8755E8]"
              />
              <span>Require Entry Confirmation Gate</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-white/85">
              <input
                type="checkbox"
                checked={spec.executionConstraints.barCloseOnly}
                onChange={(e) =>
                  onSpecChange({
                    ...spec,
                    executionConstraints: {
                      ...spec.executionConstraints,
                      barCloseOnly: e.target.checked,
                    },
                  })
                }
                className="accent-[#8755E8]"
              />
              <span>Execute Only on Bar Close</span>
            </label>
          </div>
        </div>

        {ea.strategyMode === 'grid' && (
          <div className="mt-5 pt-4 border-t border-[#241638] grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="text-xs text-[#55D8F2]">Grid Step (Points)</span>
              <input
                type="number"
                value={grid.gridStepPoints}
                onChange={(e) =>
                  updateEa({ gridConfig: { ...grid, enabled: true, gridStepPoints: Number(e.target.value) } })
                }
                className="w-full px-3 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[#55D8F2]">Max Grid Levels</span>
              <input
                type="number"
                value={grid.maxGridLevels}
                onChange={(e) =>
                  updateEa({ gridConfig: { ...grid, maxGridLevels: Number(e.target.value) } })
                }
                className="w-full px-3 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[#55D8F2]">Lot Multiplier</span>
              <input
                type="number"
                step="0.1"
                value={grid.lotMultiplier}
                onChange={(e) =>
                  updateEa({ gridConfig: { ...grid, lotMultiplier: Number(e.target.value) } })
                }
                className="w-full px-3 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[#55D8F2]">Grid Equity Circuit Breaker %</span>
              <input
                type="number"
                value={grid.equityCircuitBreakerPercent}
                onChange={(e) =>
                  updateEa({ gridConfig: { ...grid, equityCircuitBreakerPercent: Number(e.target.value) } })
                }
                className="w-full px-3 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
          </div>
        )}
      </section>

      {/* Position Management & Risk Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#241638]">
            <Sliders className="w-4 h-4 text-[#AD78FF]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-white">Position Management</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Stop-Loss Mode</span>
              <select
                value={pm.stopLossMode}
                onChange={(e) =>
                  updateEa({
                    positionManagement: {
                      ...pm,
                      stopLossMode: e.target.value as typeof pm.stopLossMode,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                <option value="FIXED_PIPS">Fixed Pips</option>
                <option value="ATR_MULTIPLE">ATR Multiple</option>
                <option value="SWING">Swing High/Low</option>
                <option value="NONE">None</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Stop-Loss Value</span>
              <input
                type="number"
                value={pm.stopLossValue}
                onChange={(e) =>
                  updateEa({
                    positionManagement: { ...pm, stopLossValue: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>

            {pm.stopLossMode === 'SWING' && (
              <label className="block space-y-1">
                <span className="text-xs text-white/75">Swing Stop Lookback (bars)</span>
                <input
                  type="number"
                  min={2}
                  max={500}
                  value={pm.swingLookbackBars ?? 5}
                  onChange={(e) => updateEa({ positionManagement: { ...pm, swingLookbackBars: Math.max(2, Math.min(500, Number(e.target.value) || 5)) } })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Take-Profit Mode</span>
              <select
                value={pm.takeProfitMode}
                onChange={(e) =>
                  updateEa({
                    positionManagement: {
                      ...pm,
                      takeProfitMode: e.target.value as typeof pm.takeProfitMode,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                <option value="FIXED_PIPS">Fixed Pips</option>
                <option value="RISK_REWARD">Risk:Reward Multiple</option>
                <option value="ATR_MULTIPLE">ATR Multiple</option>
                <option value="NONE">None</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Take-Profit Value</span>
              <input
                type="number"
                value={pm.takeProfitValue}
                onChange={(e) =>
                  updateEa({
                    positionManagement: { ...pm, takeProfitValue: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Max Open Positions</span>
              <input
                type="number"
                min={1}
                max={50}
                value={pm.maxOpenPositions}
                onChange={(e) =>
                  updateEa({
                    positionManagement: { ...pm, maxOpenPositions: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
          </div>

          <div className="pt-2 space-y-2 border-t border-[#241638] text-xs">
            <label className="flex items-center justify-between text-white/85">
              <span>Break-Even Protection ({pm.breakEvenTriggerPips}p)</span>
              <input
                type="checkbox"
                checked={pm.breakEvenEnabled}
                onChange={(e) =>
                  updateEa({ positionManagement: { ...pm, breakEvenEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
            <label className="flex items-center justify-between text-white/85">
              <span>Trailing Stop ({pm.trailingStartPips}p / {pm.trailingStepPips}p)</span>
              <input
                type="checkbox"
                checked={pm.trailingStopEnabled}
                onChange={(e) =>
                  updateEa({ positionManagement: { ...pm, trailingStopEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
            <label className="flex items-center justify-between text-white/85">
              <span>Partial Close ({pm.partialClosePercent}% at {pm.partialCloseTriggerPips}p)</span>
              <input
                type="checkbox"
                checked={pm.partialCloseEnabled}
                onChange={(e) =>
                  updateEa({ positionManagement: { ...pm, partialCloseEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#241638]">
            <ShieldCheck className="w-4 h-4 text-[#35D6A0]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-white">Risk & Execution Filters</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Position Sizing Mode</span>
              <select
                value={rm.sizingMode}
                onChange={(e) =>
                  updateEa({
                    riskManagement: {
                      ...rm,
                      sizingMode: e.target.value as typeof rm.sizingMode,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              >
                <option value="PERCENT_RISK">Percentage Equity Risk</option>
                <option value="FIXED_LOTS">Fixed Lot Size</option>
                <option value="EQUITY_RATIO">Equity Ratio Scaling</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-white/75">
                {rm.sizingMode === 'FIXED_LOTS' ? 'Fixed Lots' : 'Risk Per Trade (%)'}
              </span>
              <input
                type="number"
                step="0.01"
                value={rm.sizingMode === 'FIXED_LOTS' ? rm.fixedLots : rm.riskPercentPerTrade}
                onChange={(e) =>
                  updateEa({
                    riskManagement: {
                      ...rm,
                      ...(rm.sizingMode === 'FIXED_LOTS'
                        ? { fixedLots: Number(e.target.value) }
                        : { riskPercentPerTrade: Number(e.target.value) }),
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Max Daily Loss (%)</span>
              <input
                type="number"
                step="0.5"
                value={rm.maxDailyLossPercent}
                onChange={(e) =>
                  updateEa({
                    riskManagement: { ...rm, maxDailyLossPercent: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Max Drawdown Limit (%)</span>
              <input
                type="number"
                step="0.5"
                value={rm.maxOverallDrawdownPercent}
                onChange={(e) =>
                  updateEa({
                    riskManagement: { ...rm, maxOverallDrawdownPercent: Number(e.target.value) },
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-white/75">Max Spread Filter (Points)</span>
              <input
                type="number"
                value={flt.maxSpreadPoints}
                onChange={(e) =>
                  updateEa({ filters: { ...flt, maxSpreadPoints: Number(e.target.value) } })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-white/75">Session Window UTC (Start-End)</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={23}
                  aria-label="Session Start Hour UTC"
                  value={flt.sessionStartHourUtc}
                  onChange={(e) =>
                    updateEa({ filters: { ...flt, sessionStartHourUtc: Number(e.target.value) } })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                />
                <span className="text-white/50">-</span>
                <input
                  type="number"
                  min={0}
                  max={23}
                  aria-label="Session End Hour UTC"
                  value={flt.sessionEndHourUtc}
                  onChange={(e) =>
                    updateEa({ filters: { ...flt, sessionEndHourUtc: Number(e.target.value) } })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white"
                />
              </div>
            </label>
          </div>

          <div className="pt-2 space-y-2 border-t border-[#241638] text-xs">
            <label className="flex items-center justify-between text-white/85">
              <span>Enable UTC Trading Session Filter</span>
              <input
                type="checkbox"
                checked={flt.sessionEnabled}
                onChange={(e) =>
                  updateEa({ filters: { ...flt, sessionEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
            <label className="flex items-center justify-between text-white/85">
              <span>ATR Volatility Gate</span>
              <input
                type="checkbox"
                checked={flt.volatilityFilterEnabled}
                onChange={(e) =>
                  updateEa({ filters: { ...flt, volatilityFilterEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
            <label className="flex items-center justify-between text-white/85">
              <span>Higher Timeframe Trend Filter ({flt.higherTimeframe})</span>
              <input
                type="checkbox"
                checked={flt.trendFilterEnabled}
                onChange={(e) =>
                  updateEa({ filters: { ...flt, trendFilterEnabled: e.target.checked } })
                }
                className="accent-[#8755E8]"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
}
