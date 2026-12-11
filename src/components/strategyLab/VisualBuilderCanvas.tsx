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
  Copy,
  Layers,
  LayoutGrid,
  Plus,
  Redo2,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  COMPONENT_CATALOG_MAP,
  LIBRARY_CATEGORIES,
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
}

const NODE_TYPES = {
  strategyNode: StrategyNode,
};

function VisualBuilderCanvasInner({
  graph,
  issues,
  onGraphChange,
}: VisualBuilderCanvasProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<LibraryCategory | 'ALL'>('ALL');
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
        style: { stroke: '#AD78FF', strokeWidth: 2 },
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
    (updater: (prev: VisualGraphNodeData) => VisualGraphNodeData) => {
      if (!selectedNodeId) return;
      const nextNodes = graph.nodes.map((n) =>
        n.id === selectedNodeId ? { ...n, data: updater(n.data) } : n
      );
      commitGraph({ ...graph, nodes: nextNodes }, false);
    },
    [selectedNodeId, graph, commitGraph]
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
    () => searchComponentCatalog(searchQuery, activeCategory),
    [searchQuery, activeCategory]
  );

  const selectedCatalog = selectedNode
    ? COMPONENT_CATALOG_MAP[selectedNode.data.componentType]
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[700px]">
      {/* Left: Searchable Component Library */}
      <aside className="lg:col-span-3 rounded-xl bg-[#130E22] border border-[#2D1F4B] flex flex-col overflow-hidden">
        <div className="p-3 border-b border-[#2D1F4B] space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Component Library
            </h2>
            <span className="text-[10px] font-mono text-[#55D8F2]">
              {filteredComponents.length} blocks
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-2.5" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search strategy components"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search EMA, RSI, ATR, AND..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white placeholder:text-white/35 focus:border-[#8755E8] focus:outline-none"
            />
          </div>

          <label className="block">
            <span className="sr-only">Filter component category</span>
            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value as LibraryCategory | 'ALL')}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white/90 focus:border-[#8755E8] focus:outline-none"
            >
              <option value="ALL">All 7 Categories</option>
              {LIBRARY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {filteredComponents.map((item) => (
            <div
              key={item.type}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/mevo-component', item.type);
                e.dataTransfer.effectAllowed = 'move';
              }}
              className="group rounded-lg p-2.5 bg-[#1B1330]/75 hover:bg-[#241842] border border-[#2D1F4B] hover:border-[#8755E8]/60 transition-colors cursor-grab"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono text-[#55D8F2]">{item.category}</div>
                  <div className="text-xs font-medium text-white mt-0.5">{item.name}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Add ${item.name} to canvas`}
                  onClick={() => addComponentNode(item.type)}
                  className="shrink-0 inline-flex items-center justify-center w-6 h-6 rounded bg-[#8755E8]/25 hover:bg-[#8755E8] text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-[11px] text-white/55 mt-1 leading-snug">{item.description}</p>
            </div>
          ))}
        </div>
      </aside>

      {/* Center: Visual Node Canvas */}
      <div className="lg:col-span-6 rounded-xl bg-[#0D0916] border border-[#2D1F4B] flex flex-col overflow-hidden relative">
        {/* Canvas Toolbar */}
        <div className="px-3 py-2 border-b border-[#2D1F4B] bg-[#130E22] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo graph action"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] disabled:opacity-35 border border-[#352252]"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo graph action"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] disabled:opacity-35 border border-[#352252]"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={handleDuplicateSelected}
              disabled={!selectedNodeId}
              aria-label="Duplicate selected node"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] disabled:opacity-35 border border-[#352252]"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => selectedNodeId && handleDeleteNode(selectedNodeId)}
              disabled={!selectedNodeId}
              aria-label="Delete selected node"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-300 bg-[#1B1330] hover:bg-rose-950/60 disabled:opacity-35 border border-[#352252]"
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#55D8F2] bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Auto-Layout</span>
          </button>
        </div>

        {connectionWarning && (
          <div
            role="alert"
            className="px-3 py-2 bg-rose-950/90 border-b border-rose-500/40 text-xs text-rose-200 flex items-center justify-between"
          >
            <span>{connectionWarning}</span>
            <button
              type="button"
              onClick={() => setConnectionWarning(null)}
              className="text-[11px] underline text-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <div
          ref={canvasWrapRef}
          data-testid="visual-builder-canvas"
          className="flex-1 w-full h-full"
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
            <Background color="#2D1F4B" gap={20} />
            <Controls className="!bg-[#1B1330] !border-[#352252] [&_button]:!bg-[#1B1330] [&_button]:!border-[#352252] [&_button]:!text-white [&_svg]:!fill-white" />
            <MiniMap
              nodeColor={() => '#8755E8'}
              maskColor="rgba(11, 8, 20, 0.78)"
              style={{ width: 136, height: 88, background: '#130E22', border: '1px solid #352252', borderRadius: 8 }}
            />
          </ReactFlow>

          {contextMenu && (
            <div
              role="menu"
              style={{ left: contextMenu.x, top: contextMenu.y }}
              className="absolute z-30 w-44 rounded-lg bg-[#1B1330] border border-[#473176] shadow-2xl py-1 text-xs text-white"
            >
              <button
                type="button"
                onClick={() => {
                  const { nextGraph, newNodeIds } = duplicateVisualNodes(graph, [contextMenu.nodeId]);
                  commitGraph(nextGraph, true);
                  if (newNodeIds[0]) setSelectedNodeId(newNodeIds[0]);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#8755E8]/30"
              >
                Duplicate Node
              </button>
              <button
                type="button"
                onClick={() => handleDeleteNode(contextMenu.nodeId)}
                className="w-full text-left px-3 py-1.5 text-rose-300 hover:bg-rose-950/60"
              >
                Delete Node
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Node Properties Inspector */}
      <aside className="lg:col-span-3 rounded-xl bg-[#130E22] border border-[#2D1F4B] flex flex-col overflow-hidden">
        <div className="p-3 border-b border-[#2D1F4B] flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
            Node Properties
          </h2>
          <Layers className="w-4 h-4 text-[#AD78FF]" aria-hidden="true" />
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {!selectedNode ? (
            <div className="text-xs text-white/55 space-y-3 py-6">
              <p>Select any block on the Visual Canvas to inspect or edit its MQL5 parameters.</p>
              <div className="rounded-lg bg-[#0B0814] border border-[#2D1F4B] p-3 space-y-1.5 text-[11px] font-mono">
                <div className="text-[#55D8F2]">Port Legend</div>
                <div className="text-white/75">Cyan dot: Numeric Series (Indicator / OHLC)</div>
                <div className="text-white/75">Violet dot: Boolean Condition</div>
                <div className="text-white/75">Emerald dot: Order Signal Flow</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <div className="text-[10px] font-mono text-[#55D8F2]">{selectedNode.data.category}</div>
                <div className="text-xs font-mono text-white/50 mt-0.5">ID: {selectedNode.id}</div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-white/80">Node Display Label</span>
                <input
                  type="text"
                  value={selectedNode.data.label}
                  onChange={(e) =>
                    updateSelectedNodeData((prev) => ({ ...prev, label: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
                />
              </label>

              {selectedCatalog?.params.map((param) => {
                const rawVal = selectedNode.data.params?.[param.key] ?? param.defaultValue;
                if (param.type === 'select') {
                  return (
                    <label key={param.key} className="block space-y-1">
                      <span className="text-xs font-medium text-white/80">{param.label}</span>
                      <select
                        value={String(rawVal)}
                        onChange={(e) =>
                          updateSelectedNodeData((prev) => ({
                            ...prev,
                            timeframe: param.key === 'timeframe' ? (e.target.value as 'CURRENT') : prev.timeframe,
                            params: { ...prev.params, [param.key]: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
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
                      <span className="text-xs font-medium text-white/80">{param.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(rawVal)}
                        onChange={(e) =>
                          updateSelectedNodeData((prev) => ({
                            ...prev,
                            params: { ...prev.params, [param.key]: e.target.checked },
                          }))
                        }
                        className="rounded border-[#352252] accent-[#8755E8]"
                      />
                    </label>
                  );
                }
                return (
                  <label key={param.key} className="block space-y-1">
                    <span className="text-xs font-medium text-white/80">{param.label}</span>
                    <input
                      type="number"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={Number(rawVal)}
                      onChange={(e) =>
                        updateSelectedNodeData((prev) => ({
                          ...prev,
                          params: { ...prev.params, [param.key]: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[#0B0814] border border-[#352252] text-white focus:border-[#8755E8] focus:outline-none"
                    />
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
