import { memo } from 'react';
import { Handle, NodeProps, Position } from '@xyflow/react';
import { AlertTriangle } from 'lucide-react';
import { getComponentCatalogItem } from '../../strategyLab/componentCatalog';
import { PortDataType, VisualGraphNodeData } from '../../strategyLab/types';

function portColorClass(dataType: PortDataType): string {
  switch (dataType) {
    case 'series':
      return '!bg-[#55D8F2] !border-[#0F233D]';
    case 'boolean':
      return '!bg-[#AD78FF] !border-[#241638]';
    case 'signal':
      return '!bg-[#35D6A0] !border-[#0A291F]';
    case 'risk':
      return '!bg-amber-400 !border-amber-950';
  }
}

function categoryAccent(category: string): string {
  switch (category) {
    case 'Trend Indicators':
    case 'Momentum Indicators':
    case 'Volatility Indicators':
    case 'Volume Analysis':
    case 'Price Analysis':
    case 'Input & Data':
    case 'Indicators':
      return 'border-[#55D8F2]/40 bg-[#0F1B2E]/95';
    case 'Machine Learning':
      return 'border-[#AD78FF]/55 bg-[#1B1230]/95';
    case 'Logical Components':
      return 'border-[#8755E8]/55 bg-[#1B1230]/95';
    case 'Trading Conditions':
    case 'Execution & Risk':
      return 'border-[#35D6A0]/50 bg-[#0D211D]/95';
    default:
      return 'border-[#352252] bg-[#160E2B]/95';
  }
}

export const StrategyNode = memo(function StrategyNode({
  id,
  data,
  selected,
}: NodeProps & { data: VisualGraphNodeData & { validationError?: string } }) {
  const catalog = getComponentCatalogItem(data.componentType);
  const inputs = catalog?.inputs ?? [];
  const outputs = catalog?.outputs ?? [];
  const paramEntries = Object.entries(data.params ?? {}).slice(0, 3);

  return (
    <div
      data-testid={`strategy-node-${id}`}
      className={`min-w-[215px] max-w-[260px] rounded-xl border text-left shadow-xl transition-all ${categoryAccent(
        data.category
      )} ${
        selected
          ? 'ring-2 ring-[#AD78FF] shadow-[0_0_24px_rgba(173,120,255,0.45)]'
          : 'hover:border-[#AD78FF]/70'
      }`}
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#55D8F2]">
          {catalog?.shortTag ?? data.componentType}
        </span>
        {data.validationError ? (
          <span
            title={data.validationError}
            className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300"
          >
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            <span>Check</span>
          </span>
        ) : catalog?.implementationStatus === 'requires_integration' ? (
          <span className="text-[9px] font-mono font-semibold text-amber-300">INTEGRATION</span>
        ) : catalog?.implementationStatus === 'native' ? (
          <span className="text-[9px] font-mono font-semibold text-emerald-300">NATIVE MQL5</span>
        ) : (
          <span className="text-[10px] font-mono text-white/45">{data.componentType}</span>
        )}
      </div>

      {/* Body */}
      <div className="px-3 py-2.5">
        <div className="font-display text-xs font-semibold text-white leading-snug">
          {data.label}
        </div>

        {paramEntries.length > 0 && (
          <div className="mt-2 space-y-1">
            {paramEntries.map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-2 text-[10px] font-mono text-white/70"
              >
                <span className="truncate text-white/50">{key}</span>
                <span className="text-[#F5F3F8] font-medium">{String(value)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ports Footer */}
      {(inputs.length > 0 || outputs.length > 0) && (
        <div className="px-3 py-2 border-t border-white/10 flex items-center justify-between gap-3 text-[10px] font-mono text-white/65 relative">
          <div className="flex flex-col gap-2">
            {inputs.map((port, idx) => (
              <div key={port.id} className="relative flex items-center pl-2">
                <Handle
                  type="target"
                  position={Position.Left}
                  id={port.id}
                  style={{ top: `${Math.round(((idx + 0.5) / Math.max(inputs.length, 1)) * 100)}%` }}
                  className={`!w-3 !h-3 !-left-4 border-2 ${portColorClass(port.dataType)}`}
                />
                <span>{port.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-end gap-2 ml-auto">
            {outputs.map((port, idx) => (
              <div key={port.id} className="relative flex items-center pr-2">
                <span>{port.label}</span>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={port.id}
                  style={{ top: `${Math.round(((idx + 0.5) / Math.max(outputs.length, 1)) * 100)}%` }}
                  className={`!w-3 !h-3 !-right-4 border-2 ${portColorClass(port.dataType)}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
