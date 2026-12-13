import { memo } from 'react';
import { Handle, NodeProps, Position } from '@xyflow/react';
import { AlertTriangle } from 'lucide-react';
import { getComponentCatalogItem, getNodeParameterSummary } from '../../strategyLab/componentCatalog';
import { PortDataType, VisualGraphNodeData } from '../../strategyLab/types';

function portColorClass(dataType: PortDataType): string {
  switch (dataType) {
    case 'series':
      return '!bg-[#3F7FB8] !border-white';
    case 'boolean':
      return '!bg-[var(--mevo-primary)] !border-white';
    case 'signal':
      return '!bg-[#1F8968] !border-white';
    case 'risk':
      return '!bg-[#A9782D] !border-white';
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
      return 'bg-[#3F7FB8]';
    case 'Machine Learning':
      return 'bg-[var(--mevo-primary)]';
    case 'Logical Components':
      return 'bg-[var(--mevo-primary)]';
    case 'Trading Conditions':
    case 'Execution & Risk':
      return 'bg-[#1F8968]';
    default:
      return 'bg-[#697789]';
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
  const paramSummary = getNodeParameterSummary(catalog, data.params ?? {});

  return (
    <div
      data-testid={'strategy-node-' + id}
      className={`relative w-[190px] max-w-[220px] overflow-visible rounded-lg border bg-white text-left shadow-sm transition-all ${
        selected
          ? 'border-[var(--mevo-primary)] ring-2 ring-[var(--mevo-focus-ring)] shadow-md'
          : 'border-[#D5DDE6] hover:border-[#A9B6C4] hover:shadow-md'
      }`}
    >
      <div className={`absolute inset-y-0 left-0 w-[3px] rounded-l-lg ${categoryAccent(data.category)}`} />

      <div className="flex items-center justify-between gap-2 border-b border-[#E8EDF2] px-3 py-2 pl-4">
        <span className="truncate text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--mevo-primary)]">
          {catalog?.shortTag ?? data.componentType}
        </span>
        {data.validationError ? (
          <span title={data.validationError} className="inline-flex shrink-0 items-center gap-1 text-[9px] font-semibold text-[#A9782D]">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            <span>Check</span>
          </span>
        ) : catalog?.implementationStatus === 'requires_integration' ? (
          <span className="shrink-0 rounded border border-[#E8D7B8] bg-[#FBF4E8] px-1.5 py-0.5 text-[8px] font-semibold text-[#91651F]">
            Integration
          </span>
        ) : catalog?.implementationStatus === 'native' ? (
          <span className="shrink-0 rounded border border-[#C9E4D8] bg-[#EAF5F0] px-1.5 py-0.5 text-[8px] font-semibold text-[#1F8968]">
            Native
          </span>
        ) : null}
      </div>

      <div className="px-3 py-2 pl-4">
        <div className="font-display text-[12px] font-semibold leading-snug text-[#1B2634]">
          {data.label}
        </div>
        {paramSummary.items.length > 0 && (
          <div className="mt-1.5 space-y-0.5">
            {paramSummary.items.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 text-[9px] leading-4">
                <span className="truncate text-[#8793A1]">{item.label}</span>
                <span className="truncate font-mono text-[#344253]">{item.value}</span>
              </div>
            ))}
            {paramSummary.remaining > 0 && (
              <div className="pt-0.5 text-right text-[8px] text-[#8793A1]">
                +{paramSummary.remaining} more
              </div>
            )}
          </div>
        )}
      </div>

      {(inputs.length > 0 || outputs.length > 0) && (
        <div className="relative flex items-center justify-between gap-3 border-t border-[#E8EDF2] px-3 py-1.5 text-[9px] text-[#697789]">
          <div className="flex flex-col gap-1.5">
            {inputs.map((port, idx) => (
              <div key={port.id} className="relative flex items-center pl-1.5">
                <Handle
                  type="target"
                  position={Position.Left}
                  id={port.id}
                  style={{ top: `${Math.round(((idx + 0.5) / Math.max(inputs.length, 1)) * 100)}%` }}
                  className={`!-left-[18px] !h-2.5 !w-2.5 !border-2 ${portColorClass(port.dataType)}`}
                />
                <span>{port.label}</span>
              </div>
            ))}
          </div>

          <div className="ml-auto flex flex-col items-end gap-1.5">
            {outputs.map((port, idx) => (
              <div key={port.id} className="relative flex items-center pr-1.5">
                <span>{port.label}</span>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={port.id}
                  style={{ top: `${Math.round(((idx + 0.5) / Math.max(outputs.length, 1)) * 100)}%` }}
                  className={`!-right-[18px] !h-2.5 !w-2.5 !border-2 ${portColorClass(port.dataType)}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
