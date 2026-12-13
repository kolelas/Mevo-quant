import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '@xyflow/react/dist/style.css';
import {
  Background,
  Connection,
  Controls,
  Edge,
  MiniMap,
  Node,
  OnConnect,
  OnEdgesChange,
  OnNodesChange,
  ReactFlow,
  ReactFlowInstance,
  ReactFlowProvider,
  addEdge,
} from '@xyflow/react';
import {
  Activity,
  BrainCircuit,
  ChevronDown,
  Copy,
  Database,
  GitBranch,
  Layers,
  LayoutGrid,
  Plus,
  Redo2,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  COMPONENT_CATALOG_MAP,
  normalizeComponentParamValue,
  searchComponentCatalog,
} from '../../strategyLab/componentCatalog';
import {
  autoLayoutVisualGraph,
  duplicateVisualNodes,
  isValidNodeConnection,
} from '../../strategyLab/graphSync';
import {
  ComponentTypeId,
  LibraryCategory,
  ValidationIssue,
  VisualGraphEdge,
  VisualGraphNode,
  VisualGraphNodeData,
  VisualGraphState,
} from '../../strategyLab/types';
import { StrategyNode } from './StrategyNode';

interface VisualBuilderCanvasProps {
  graph: VisualGraphState;
  issues: ValidationIssue[];
  onGraphChange: (nextGraph: VisualGraphState) => void;
  onSelectAiTemplate?: (templateId: string, prompt: string) => void;
}

const AI_PROMPT_TEMPLATES = [
  {
    id: 'lstm-trend-follower',
    name: 'LSTM Trend Follower',
    prompt: 'Design an LSTM trend-following strategy for MetaTrader 5. Specify the market features, sequence lookback, prediction score, confidence threshold, trend confirmation, entry/exit rules and risk controls. Separate the model-training pipeline from live inference. The current Strategy Lab does not have an LSTM training or inference runtime connected: do not fake one or replace it silently with EMA logic. Use supported native blocks for any executable parts and clearly list the model adapter as a required integration.',
  },
  {
    id: 'sentiment-news-catalyst',
    name: 'Sentiment & News Catalyst',
    prompt: 'Design a sentiment and news-catalyst trading strategy. Define the news source contract, sentiment score scale, event-impact classification, symbol mapping, stale-data handling, event blackout rules and confirmation logic. The sentiment API, news feed and LLM news parser are design-stage integrations in this project. Do not claim they are live or use fabricated sentiment values. Separate executable native rules from the integrations still required.',
  },
  {
    id: 'reinforcement-learning-scalper',
    name: 'Reinforcement Learning Scalper',
    prompt: 'Design a reinforcement-learning scalping architecture using a PPO policy. Define observations, allowed actions, reward function, risk constraints, training/validation separation, inference latency requirements and a safe fallback when policy output is unavailable. PPO training and live inference are not connected in this Strategy Lab. Do not generate a pretend policy or claim a working RL execution engine; mark those pieces as required integrations and implement only supported native MQL5 controls.',
  },
  {
    id: 'mean-reversion-machine',
    name: 'Mean Reversion Machine',
    prompt: 'Build a native MQL5 mean-reversion strategy using RSI and Bollinger Bands. Define range/regime filters, entry thresholds, confirmation, exits, stop-loss, take-profit, position sizing and invalidation conditions. Prefer supported native indicators and logical blocks. Do not introduce external model or data dependencies unless you identify them as optional integrations.',
  },
  {
    id: 'multi-timeframe-breakout-ai',
    name: 'Multi-Timeframe Breakout AI',
    prompt: 'Design a multi-timeframe breakout strategy. Define the higher-timeframe directional bias, lower-timeframe breakout trigger, ATR volatility filter, spread/session gates, retest rules and protective exits. XGBoost or neural prediction may be proposed as an optional integration, but must not be treated as connected in the current project. Generate native executable rules only for features the Strategy Lab currently supports.',
  },
  {
    id: 'statistical-arbitrage',
    name: 'Statistical Arbitrage',
    prompt: 'Design a statistical-arbitrage strategy for a configurable pair of instruments. Specify synchronised multi-symbol data, spread construction, hedge ratio estimation, stationarity/cointegration checks, z-score entry/exit thresholds, hedge sizing, execution synchronisation and exposure limits. The current visual compiler does not yet implement a full multi-symbol statistical-arbitrage engine. Do not substitute unrelated indicators or claim pair execution works; identify each missing data, modelling and execution integration separately.',
  },
];

const PALETTE_GROUPS: Array<{
  id: string;
  title: string;
  categories: LibraryCategory[];
  icon: typeof Database;
  defaultOpen: boolean;
}> = [
  { id: 'data', title: 'Input & Data', categories: ['Input & Data'], icon: Database, defaultOpen: true },
  { id: 'ml', title: 'Machine Learning', categories: ['Machine Learning'], icon: BrainCircuit, defaultOpen: true },
  {
    id: 'indicators',
    title: 'Indicators',
    categories: ['Indicators', 'Trend Indicators', 'Momentum Indicators', 'Volatility Indicators', 'Volume Analysis'],
    icon: Activity,
    defaultOpen: true,
  },
  { id: 'risk', title: 'Execution & Risk', categories: ['Execution & Risk', 'Trading Conditions'], icon: ShieldCheck, defaultOpen: true },
  { id: 'logic', title: 'Price Action & Logic', categories: ['Price Analysis', 'Logical Components'], icon: GitBranch, defaultOpen: false },
];

const NODE_TYPES = {
  strategyNode: StrategyNode,
};

function VisualBuilderCanvasInner({
  graph,
  issues,
  onGraphChange,
  onSelectAiTemplate,
}: VisualBuilderCanvasProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [templatesExpanded, setTemplatesExpanded] = useState(true);
  const [buildingBlocksExpanded, setBuildingBlocksExpanded] = useState(true);
  const [expandedPaletteGroups, setExpandedPaletteGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(PALETTE_GROUPS.map((group) => [group.id, group.defaultOpen]))
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [clipboardNodeIds, setClipboardNodeIds] = useState<string[]>([]);
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);

  const [undoStack, setUndoStack] = useState<VisualGraphState[]>([]);
  const [redoStack, setRedoStack] = useState<VisualGraphState[]>([]);
  const [nodeRuntimeState, setNodeRuntimeState] = useState<
    Record<
      string,
      {
        measured?: { width?: number; height?: number };
        selected?: boolean;
        dragging?: boolean;
      }
    >
  >({});
  const activeTextEditRef = useRef<string | null>(null);
  const reactFlowRef = useRef<ReactFlowInstance | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const commitGraph = useCallback(
    (nextGraph: VisualGraphState, recordHistory = true) => {
      if (recordHistory) {
        setUndoStack((prev) => [...prev.slice(-24), graph]);
        setRedoStack([]);
      }
      onGraphChange(nextGraph);
    },
    [graph, onGraphChange]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, graph]);
    onGraphChange(prev);
  }, [undoStack, graph, onGraphChange]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, graph]);
    onGraphChange(next);
  }, [redoStack, graph, onGraphChange]);

  const issueByNodeId = useMemo(() => {
    const map = new Map<string, string>();
    for (const issue of issues) {
      if (issue.nodeId && !map.has(issue.nodeId)) {
        map.set(issue.nodeId, issue.message);
      }
    }
    return map;
  }, [issues]);

  const rfNodes = useMemo<Node[]>(
    () =>
      graph.nodes.map((n) => ({
        ...n,
        measured: nodeRuntimeState[n.id]?.measured,
        selected: nodeRuntimeState[n.id]?.selected,
        dragging: nodeRuntimeState[n.id]?.dragging,
        data: {
          ...n.data,
          validationError: issueByNodeId.get(n.id),
        },
      })),
    [graph.nodes, issueByNodeId, nodeRuntimeState]
  );

  const rfEdges = useMemo<Edge[]>(
    () =>
      graph.edges.map((e) => ({
        ...e,
        style: { stroke: 'var(--mevo-chart-primary)', strokeWidth: 2 },
      })),
    [graph.edges]
  );

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      const updated = changes.applyTo(rfNodes);
      const changeList = changes.toArray();

      setNodeRuntimeState((prev) => {
        const next = { ...prev };
        for (const u of updated) {
          next[u.id] = {
            measured: u.measured,
            selected: u.selected,
            dragging: u.dragging,
          };
        }
        return next;
      });

      const hasPositionOrStructure = changeList.some(
        (c) => c.type === 'position' || c.type === 'remove' || c.type === 'add' || c.type === 'replace'
      );
      if (!hasPositionOrStructure) return;

      const hasCommittedDrop = changeList.some(
        (c) => c.type === 'remove' || c.type === 'add' || (c.type === 'position' && c.dragging === false)
      );
      const nextGraph: VisualGraphState = {
        ...graph,
        nodes: updated.map((n) => ({
          id: n.id,
          type: 'strategyNode',
          position: n.position,
          data: n.data as VisualGraphNodeData,
        })),
      };
      if (hasCommittedDrop) {
        commitGraph(nextGraph, true);
      } else {
        onGraphChange(nextGraph);
      }
    },
    [rfNodes, graph, commitGraph, onGraphChange]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      const changeList = changes.toArray();
      const hasStructural = changeList.some((c) => c.type === 'remove' || c.type === 'add' || c.type === 'replace');
      if (!hasStructural) return;
      const updated = changes.applyTo(rfEdges) as unknown as VisualGraphEdge[];
      const nextGraph: VisualGraphState = {
        ...graph,
        edges: updated.map((e) => ({
          id: e.id,
          source: e.source,
          sourceHandle: e.sourceHandle ?? undefined,
          target: e.target,
          targetHandle: e.targetHandle ?? undefined,
          animated: e.animated,
        })),
      };
      commitGraph(nextGraph, true);
    },
    [rfEdges, graph, commitGraph]
  );

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const check = isValidNodeConnection(graph.nodes, graph.edges, connection);
      if (!check.valid) {
        setConnectionWarning(check.reason ?? 'Connection rejected.');
        return;
      }
      setConnectionWarning(null);
      const newEdges = addEdge(
        {
          ...connection,
          id: `edge-${Date.now().toString(36)}`,
          animated: true,
        },
        rfEdges
      ) as unknown as VisualGraphEdge[];
      commitGraph(
        {
          ...graph,
          edges: newEdges.map((e) => ({
            id: e.id,
            source: e.source,
            sourceHandle: e.sourceHandle ?? undefined,
            target: e.target,
            targetHandle: e.targetHandle ?? undefined,
            animated: true,
          })),
        },
        true
      );
    },
    [graph, rfEdges, commitGraph]
  );

  const addComponentNode = useCallback(
    (type: ComponentTypeId, position?: { x: number; y: number }) => {
      const catalog = COMPONENT_CATALOG_MAP[type];
      if (!catalog) return;
      const defaultParams: Record<string, number | string | boolean> = {};
      for (const p of catalog.params) {
        defaultParams[p.key] = p.defaultValue;
      }
      const id = `node-${type.toLowerCase()}-${Date.now().toString(36).slice(-5)}`;
      const isIndicator = [
        'EMA',
        'SMA',
        'WMA',
        'ADX',
        'Ichimoku',
        'RSI',
        'CCI',
        'MACD',
        'Stochastic',
        'ATR',
        'BollingerBands',
        'VWAP',
        'TickVolume',
        'SupportResistance',
        'PivotLevels',
        'Fibonacci',
      ].includes(type);

      const nextNode: VisualGraphNode = {
        id,
        type: 'strategyNode',
        position: position ?? {
          x: 160 + (graph.nodes.length % 4) * 60,
          y: 120 + (graph.nodes.length % 5) * 80,
        },
        data: {
          componentType: type,
          category: catalog.category,
          label: catalog.name.split(' (')[0],
          timeframe: 'CURRENT',
          linkedIndicatorId: isIndicator ? id : undefined,
          params: defaultParams,
        },
      };
      commitGraph({ ...graph, nodes: [...graph.nodes, nextNode] }, true);
      setSelectedNodeId(id);
      setConnectionWarning(null);
    },
    [graph, commitGraph]
  );

  const handleDropOnCanvas = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const componentType = e.dataTransfer.getData('application/mevo-component') as ComponentTypeId;
      if (!componentType || !COMPONENT_CATALOG_MAP[componentType]) return;
      const bounds = canvasWrapRef.current?.getBoundingClientRect();
      const position =
        reactFlowRef.current && bounds
          ? reactFlowRef.current.screenToFlowPosition({
              x: e.clientX,
              y: e.clientY,
            })
          : { x: 240, y: 180 };
      addComponentNode(componentType, position);
    },
    [addComponentNode]
  );

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  );

  const updateSelectedNodeData = useCallback(
    (
      updater: (prev: VisualGraphNodeData) => VisualGraphNodeData,
      recordHistory = true
    ) => {
      if (!selectedNodeId) return;
      const nextNodes = graph.nodes.map((n) =>
        n.id === selectedNodeId ? { ...n, data: updater(n.data) } : n
      );
      commitGraph({ ...graph, nodes: nextNodes }, recordHistory);
    },
    [selectedNodeId, graph, commitGraph]
  );

  const updateTextNodeData = useCallback(
    (updater: (prev: VisualGraphNodeData) => VisualGraphNodeData, editKey: string) => {
      const isFirstChangeInEdit = activeTextEditRef.current !== editKey;
      activeTextEditRef.current = editKey;
      updateSelectedNodeData(updater, isFirstChangeInEdit);
    },
    [updateSelectedNodeData]
  );

  const handleDuplicateSelected = useCallback(() => {
    const targets = selectedNodeId ? [selectedNodeId] : clipboardNodeIds;
    if (targets.length === 0) return;
    const { nextGraph, newNodeIds } = duplicateVisualNodes(graph, targets);
    commitGraph(nextGraph, true);
    if (newNodeIds[0]) setSelectedNodeId(newNodeIds[0]);
  }, [selectedNodeId, clipboardNodeIds, graph, commitGraph]);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      commitGraph(
        {
          ...graph,
          nodes: graph.nodes.filter((n) => n.id !== nodeId),
          edges: graph.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        },
        true
      );
      if (selectedNodeId === nodeId) setSelectedNodeId(null);
      setContextMenu(null);
    },
    [graph, selectedNodeId, commitGraph]
  );

  // Keyboard shortcuts (Undo, Redo, Copy, Paste, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedNodeId) {
        setClipboardNodeIds([selectedNodeId]);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboardNodeIds.length > 0) {
        e.preventDefault();
        const { nextGraph, newNodeIds } = duplicateVisualNodes(graph, clipboardNodeIds);
        commitGraph(nextGraph, true);
        if (newNodeIds[0]) setSelectedNodeId(newNodeIds[0]);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNodeId) {
        handleDeleteNode(selectedNodeId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, selectedNodeId, clipboardNodeIds, graph, commitGraph, handleDeleteNode]);

  const filteredComponents = useMemo(
    () => searchComponentCatalog(searchQuery),
    [searchQuery]
  );

  const selectedCatalog = selectedNode
    ? COMPONENT_CATALOG_MAP[selectedNode.data.componentType]
    : null;

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-1 overflow-hidden bg-[#F6F8FA] lg:grid-cols-[220px_minmax(0,1fr)_280px] 2xl:grid-cols-[284px_minmax(0,1fr)_332px]">
      {/* Left: AI Templates and Building Blocks */}
      <aside className="flex min-h-0 flex-col overflow-hidden border-r border-[#DDE3EA] bg-white">
        <section className="shrink-0 border-b border-[#E8EDF2]">
          <button
            type="button"
            aria-expanded={templatesExpanded}
            onClick={() => setTemplatesExpanded((open) => !open)}
            className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-white text-left hover:bg-[#F8FAFC]"
          >
            <span className="flex items-center gap-2 text-[11px] font-semibold text-[#1B2634]">
              <Sparkles className="w-3.5 h-3.5 text-[#7357C8]" aria-hidden="true" />
              AI Prompts &amp; Templates
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-[#8793A1] transition-transform ${templatesExpanded ? '' : '-rotate-90'}`} aria-hidden="true" />
          </button>
          {templatesExpanded && (
            <div className="max-h-[190px] overflow-y-auto px-3 py-2 space-y-0.5">
              <div className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#96A1AF]">
                Pre-configured Templates
              </div>
              {AI_PROMPT_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => onSelectAiTemplate?.(template.id, template.prompt)}
                  className="w-full rounded-md px-2 py-1.5 text-left text-[11px] leading-snug text-[#344253] hover:bg-[#F1F4F7] hover:text-[#1B2634] transition-colors flex items-center justify-between gap-2"
                >
                  <span>{template.name}</span>
                  <span className="shrink-0 text-[8px] font-semibold uppercase tracking-wide text-[#7357C8]">AI</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="flex min-h-0 flex-1 flex-col">
          <button
            type="button"
            aria-expanded={buildingBlocksExpanded}
            onClick={() => setBuildingBlocksExpanded((open) => !open)}
            className="w-full shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[#E8EDF2] bg-white text-left hover:bg-[#F8FAFC]"
          >
            <span className="flex items-center gap-2 text-[11px] font-semibold text-[#1B2634]">
              <Layers className="w-3.5 h-3.5 text-[#697789]" aria-hidden="true" />
              Building Blocks &amp; Nodes
            </span>
            <span className="flex items-center gap-2">
              <span className="text-[9px] font-mono text-[#8793A1]">{filteredComponents.length}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-[#8793A1] transition-transform ${buildingBlocksExpanded ? '' : '-rotate-90'}`} aria-hidden="true" />
            </span>
          </button>

          {buildingBlocksExpanded && (
            <>
              <div className="shrink-0 px-3 py-2 border-b border-[#E8EDF2]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#96A1AF] absolute left-2.5 top-2" aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Search strategy components"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search nodes and modules..."
                    className="w-full pl-8 pr-3 py-2 text-[11px] rounded-md bg-white border border-[#DDE3EA] text-[#1B2634] placeholder:text-[#96A1AF] focus:border-[#7357C8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
                {PALETTE_GROUPS.map((group) => {
                  const items = filteredComponents.filter((item) => group.categories.includes(item.category));
                  if (items.length === 0) return null;
                  const isOpen = expandedPaletteGroups[group.id] ?? group.defaultOpen;
                  const GroupIcon = group.icon;
                  return (
                    <section key={group.id} className="overflow-hidden border-b border-[#E8EDF2] bg-white">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setExpandedPaletteGroups((previous) => ({
                            ...previous,
                            [group.id]: !isOpen,
                          }))
                        }
                        className="w-full flex items-center gap-2 px-1 py-2 text-left hover:bg-[#F8FAFC] transition-colors"
                      >
                        <ChevronDown className={`w-3 h-3 text-[#8793A1] transition-transform ${isOpen ? '' : '-rotate-90'}`} aria-hidden="true" />
                        <GroupIcon className="w-3.5 h-3.5 text-[#697789]" aria-hidden="true" />
                        <span className="flex-1 text-[10px] font-semibold text-[#344253]">{group.title}</span>
                        <span className="text-[9px] font-mono text-[#96A1AF]">{items.length}</span>
                      </button>
                      {isOpen && (
                        <div className="px-1 pb-2 space-y-0.5">
                          {items.map((item) => (
                            <div
                              key={item.type}
                              title={item.description}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/mevo-component', item.type);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              className="group rounded-md px-2 py-1.5 bg-white hover:bg-[#F6F8FA] border border-transparent hover:border-[#DDE3EA] transition-colors cursor-grab"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] font-medium leading-snug text-[#344253]">{item.name}</div>
                                  {item.implementationStatus === 'requires_integration' && (
                                    <div className="mt-0.5 text-[8px] font-semibold text-[#A9782D]">Integration required</div>
                                  )}
                                  {item.implementationStatus === 'native' && (
                                    <div className="mt-0.5 text-[8px] font-semibold text-[#1F8968]">Native MQL5 settings</div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Add ${item.name} to canvas`}
                                  onClick={() => addComponentNode(item.type)}
                                  className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded border border-[#DDE3EA] bg-white hover:bg-[#7357C8] hover:border-[#7357C8] text-[#697789] hover:text-white transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                              
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
                {filteredComponents.length === 0 && (
                  <div className="py-6 text-center text-[11px] text-[#8793A1]">No matching blocks found.</div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Center: Visual Node Canvas */}
      <div className="relative flex min-h-0 min-w-0 flex-col overflow-hidden border-r border-[#DDE3EA] bg-[#F6F8FA]">
        {/* Canvas Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE3EA] bg-white px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo graph action"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] text-[#344253] bg-white hover:bg-[#F1F4F7] disabled:opacity-35 border border-[#DDE3EA]"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo graph action"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] text-[#344253] bg-white hover:bg-[#F1F4F7] disabled:opacity-35 border border-[#DDE3EA]"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={handleDuplicateSelected}
              disabled={!selectedNodeId}
              aria-label="Duplicate selected node"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] text-[#344253] bg-white hover:bg-[#F1F4F7] disabled:opacity-35 border border-[#DDE3EA]"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => selectedNodeId && handleDeleteNode(selectedNodeId)}
              disabled={!selectedNodeId}
              aria-label="Delete selected node"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] text-[#B65B63] bg-white hover:bg-[#FBF0F1] disabled:opacity-35 border border-[#DDE3EA]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              commitGraph(autoLayoutVisualGraph(graph), true);
              setTimeout(() => reactFlowRef.current?.fitView({ padding: 0.2 }), 40);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold text-[#5F46AC] bg-white hover:bg-[#F1EDFA] border border-[#DDE3EA]"
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Auto-Layout</span>
          </button>
        </div>

        {connectionWarning && (
          <div
            role="alert"
            className="px-3 py-2 bg-[#FBF0F1] border-b border-[#E8C9CC] text-xs text-[#A94752] flex items-center justify-between"
          >
            <span>{connectionWarning}</span>
            <button
              type="button"
              onClick={() => setConnectionWarning(null)}
              className="text-[11px] underline text-[#A94752]"
            >
              Dismiss
            </button>
          </div>
        )}

        <div
          ref={canvasWrapRef}
          data-testid="visual-builder-canvas"
          className="min-h-0 flex-1 w-full h-full"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }}
          onDrop={handleDropOnCanvas}
          onClick={() => setContextMenu(null)}
        >
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            nodeTypes={NODE_TYPES}
            onInit={(instance) => {
              reactFlowRef.current = instance;
            }}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_evt, node) => {
              setSelectedNodeId(node.id);
              setContextMenu(null);
            }}
            onNodeContextMenu={(evt, node) => {
              evt.preventDefault();
              setSelectedNodeId(node.id);
              const bounds = canvasWrapRef.current?.getBoundingClientRect();
              setContextMenu({
                nodeId: node.id,
                x: evt.clientX - (bounds?.left ?? 0),
                y: evt.clientY - (bounds?.top ?? 0),
              });
            }}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.25}
          >
            <Background color="#E7ECF1" gap={24} />
            <Controls className="!bg-white !border-[#DDE3EA] [&_button]:!bg-white [&_button]:!border-[#DDE3EA] [&_button]:!text-[#344253] [&_svg]:!fill-[#344253]" />
            <MiniMap
              nodeColor={() => '#7357C8'}
              maskColor="rgba(246, 248, 250, 0.78)"
              style={{ width: 136, height: 88, background: '#FFFFFF', border: '1px solid #DDE3EA', borderRadius: 8 }}
            />
          </ReactFlow>

          {contextMenu && (
            <div
              role="menu"
              style={{ left: contextMenu.x, top: contextMenu.y }}
              className="absolute z-30 w-44 rounded-lg bg-white border border-[#DDE3EA] shadow-lg py-1 text-xs text-[#344253]"
            >
              <button
                type="button"
                onClick={() => {
                  const { nextGraph, newNodeIds } = duplicateVisualNodes(graph, [contextMenu.nodeId]);
                  commitGraph(nextGraph, true);
                  if (newNodeIds[0]) setSelectedNodeId(newNodeIds[0]);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#F1EDFA]"
              >
                Duplicate Node
              </button>
              <button
                type="button"
                onClick={() => handleDeleteNode(contextMenu.nodeId)}
                className="w-full text-left px-3 py-1.5 text-[#B65B63] hover:bg-[#FBF0F1]"
              >
                Delete Node
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Node Properties Inspector */}
      <aside className="flex min-h-0 flex-col overflow-hidden bg-white">
        <div className="flex items-center justify-between border-b border-[#E8EDF2] px-5 py-4">
          <h2 className="font-display text-[13px] font-semibold text-[#1B2634]">
            Node Properties
          </h2>
          <Layers className="w-4 h-4 text-[#7357C8]" aria-hidden="true" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5">
          {!selectedNode ? (
            <div className="space-y-4 py-6 text-[11px] text-[#697789]">
              <p>Select any block on the Visual Canvas to inspect or edit its MQL5 parameters.</p>
              <div className="rounded-md border border-[#DDE3EA] bg-[#F6F8FA] p-3 space-y-1.5 text-[10px] font-mono">
                <div className="text-[#5F46AC]">Port Legend</div>
                <div className="text-[#697789]">Cyan dot: Numeric Series (Indicator / OHLC)</div>
                <div className="text-[#697789]">Violet dot: Boolean Condition</div>
                <div className="text-[#697789]">Emerald dot: Order Signal Flow</div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-[9px] font-mono text-[#8793A1]">{selectedNode.data.category}</div>
                <div className="mt-1 text-[9px] font-mono text-[#96A1AF]">ID: {selectedNode.id}</div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[10px] font-semibold text-[#697789]">Node Display Label</span>
                <input
                  type="text"
                  value={selectedNode.data.label}
                  onFocus={() => { activeTextEditRef.current = null; }}
                  onChange={(e) =>
                    updateTextNodeData((prev) => ({ ...prev, label: e.target.value }), 'node-label')
                  }
                  onBlur={() => { activeTextEditRef.current = null; }}
                  className="w-full rounded-md border border-[#DDE3EA] bg-white px-3 py-2 text-[11px] text-[#1B2634] focus:border-[#7357C8] focus:outline-none"
                />
              </label>

              {selectedCatalog?.description && (
                <p className="rounded-md border border-[#E8EDF2] bg-[#F8FAFC] p-3 text-[10px] leading-relaxed text-[#697789]">
                  {selectedCatalog.description}
                </p>
              )}

              {selectedCatalog?.params.map((param) => {
                const rawVal = selectedNode.data.params?.[param.key] ?? param.defaultValue;
                const updateParam = (value: string | number | boolean) => {
                  const validated = normalizeComponentParamValue(param, value);
                  if (validated === null) return;
                  updateSelectedNodeData((prev) => ({
                    ...prev,
                    timeframe: param.key === 'timeframe'
                      ? (validated as VisualGraphNodeData['timeframe'])
                      : prev.timeframe,
                    params: { ...prev.params, [param.key]: validated },
                  }));
                };

                if (param.type === 'select') {
                  return (
                    <label key={param.key} className="block space-y-1.5">
                      <span className="text-[10px] font-semibold text-[#697789]">{param.label}</span>
                      <select
                        value={String(rawVal)}
                        onChange={(e) => updateParam(e.target.value)}
                        className="w-full rounded-md border border-[#DDE3EA] bg-white px-3 py-2 text-[11px] text-[#1B2634] focus:border-[#7357C8] focus:outline-none"
                      >
                        {param.options?.map((opt) => (
                          <option key={String(opt.value)} value={String(opt.value)}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }
                if (param.type === 'boolean') {
                  return (
                    <label key={param.key} className="flex items-center justify-between py-1">
                      <span className="text-[10px] font-semibold text-[#697789]">{param.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(rawVal)}
                        onChange={(e) => updateParam(e.target.checked)}
                        className="rounded border-[#DDE3EA] accent-[#7357C8]"
                      />
                    </label>
                  );
                }
                if (param.type === 'text') {
                  return (
                    <label key={param.key} className="block space-y-1.5">
                      <span className="text-[10px] font-semibold text-[#697789]">{param.label}</span>
                      <input
                        type="text"
                        value={String(rawVal)}
                        onFocus={() => { activeTextEditRef.current = null; }}
                        onChange={(e) =>
                          updateTextNodeData((prev) => ({
                            ...prev,
                            params: { ...prev.params, [param.key]: e.target.value },
                          }), `param-${param.key}`)
                        }
                        onBlur={() => { activeTextEditRef.current = null; }}
                        className="w-full rounded-md border border-[#DDE3EA] bg-white px-3 py-2 text-[11px] font-mono text-[#1B2634] focus:border-[#7357C8] focus:outline-none"
                      />
                    </label>
                  );
                }
                return (
                  <label key={param.key} className="block space-y-1.5">
                    <span className="text-[10px] font-semibold text-[#697789]">{param.label}</span>
                    <input
                      type="number"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={String(rawVal)}
                      onChange={(e) => {
                        if (e.target.value === '') return;
                        updateParam(Number(e.target.value));
                      }}
                      className="w-full rounded-md border border-[#DDE3EA] bg-white px-3 py-2 text-[11px] font-mono text-[#1B2634] focus:border-[#7357C8] focus:outline-none"
                    />
                    {(param.min !== undefined || param.max !== undefined) && (
                      <span className="block text-[9px] text-[#96A1AF]">
                        {param.min !== undefined ? `Min ${param.min}` : ''}
                        {param.min !== undefined && param.max !== undefined ? ' · ' : ''}
                        {param.max !== undefined ? `Max ${param.max}` : ''}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export function VisualBuilderCanvas(props: VisualBuilderCanvasProps) {
  return (
    <ReactFlowProvider>
      <VisualBuilderCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
