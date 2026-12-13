import { getComponentCatalogItem } from './componentCatalog';
import { computeSpecHash } from './schema';
import {
  ComparisonOperatorKind,
  ComponentTypeId,
  ConditionExpression,
  IndicatorDefinitionSpec,
  IndicatorKind,
  LogicGroupNode,
  LogicOperatorKind,
  OperandRef,
  PortDataType,
  StrategySpecification,
  TimeframeCode,
  TradingConditionKind,
  VisualGraphEdge,
  VisualGraphNode,
  VisualGraphState,
} from './types';

const INDICATOR_TYPES = new Set<string>([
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
  'PriceAction',
]);

const COMPARISON_TYPES = new Set<string>([
  'GT',
  'LT',
  'EQ',
  'CROSS_ABOVE',
  'CROSS_BELOW',
  'RISING',
  'FALLING',
  'BETWEEN',
  'VALUE_COMPARE',
  'CandleCondition',
  'BreakoutCondition',
]);

const LOGIC_GATE_TYPES = new Set<string>(['AND', 'OR', 'NOT']);
const TRADING_ACTION_TYPES = new Set<string>([
  'BUY_SIGNAL',
  'SELL_SIGNAL',
  'ENTRY_CONFIRMATION',
  'EXIT_CONDITION',
  'STOP_LOSS_RULE',
  'TAKE_PROFIT_RULE',
  'SmartTakeProfitStopLoss',
  'TrailingATR',
  'PyramidingMatrix',
  'DynamicLotSizing',
  'BreakevenTrigger',
]);

export function getPortDataType(node: VisualGraphNode, handleId: string | null | undefined, direction: 'source' | 'target'): PortDataType | null {
  const catalog = getComponentCatalogItem(node.data.componentType);
  if (!catalog) return null;
  const list = direction === 'source' ? catalog.outputs : catalog.inputs;
  if (!list.length) return null;
  if (!handleId) return list[0].dataType;
  const match = list.find((p) => p.id === handleId);
  return match ? match.dataType : null;
}

export function wouldCreateCycle(
  edges: VisualGraphEdge[],
  sourceId: string,
  targetId: string
): boolean {
  if (sourceId === targetId) return true;
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const arr = adjacency.get(edge.source) ?? [];
    arr.push(edge.target);
    adjacency.set(edge.source, arr);
  }
  const existing = adjacency.get(sourceId) ?? [];
  adjacency.set(sourceId, [...existing, targetId]);

  const visited = new Set<string>();
  const stack = [targetId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === sourceId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adjacency.get(curr) ?? []) {
      stack.push(next);
    }
  }
  return false;
}

export function isValidNodeConnection(
  nodes: VisualGraphNode[],
  edges: VisualGraphEdge[],
  connection: {
    source?: string | null;
    target?: string | null;
    sourceHandle?: string | null;
    targetHandle?: string | null;
  }
): { valid: boolean; reason?: string } {
  if (!connection.source || !connection.target) {
    return { valid: false, reason: 'Missing source or target node.' };
  }
  if (connection.source === connection.target) {
    return { valid: false, reason: 'Cannot connect a node directly to itself.' };
  }
  const sourceNode = nodes.find((n) => n.id === connection.source);
  const targetNode = nodes.find((n) => n.id === connection.target);
  if (!sourceNode || !targetNode) {
    return { valid: false, reason: 'Source or target node does not exist.' };
  }

  const outType = getPortDataType(sourceNode, connection.sourceHandle, 'source');
  const inType = getPortDataType(targetNode, connection.targetHandle, 'target');
  if (!outType || !inType) {
    return { valid: false, reason: 'Selected node port does not exist.' };
  }
  if (outType !== inType) {
    return {
      valid: false,
      reason: `Incompatible ports: cannot connect "${outType}" output to "${inType}" input.`,
    };
  }

  // Each declared input is a single connection slot. Without this guard,
  // a second edge can silently overwrite or be ignored during graph-to-spec mapping.
  const targetCatalog = getComponentCatalogItem(targetNode.data.componentType);
  const targetHandle = connection.targetHandle ?? targetCatalog.inputs[0]?.id;
  if (targetHandle && edges.some(
    (edge) => edge.target === connection.target && edge.targetHandle === targetHandle
  )) {
    return {
      valid: false,
      reason: 'This input is already connected. Remove its existing connection before adding another.',
    };
  }

  if (wouldCreateCycle(edges, connection.source, connection.target)) {
    return { valid: false, reason: 'Connection would introduce a directed feedback cycle.' };
  }
  return { valid: true };
}

const INDICATOR_OUTPUT_HANDLES: Record<string, Record<string, string>> = {
  ADX: { Main: 'out-main', PlusDI: 'out-plus', MinusDI: 'out-minus' },
  Ichimoku: {
    Tenkan: 'out-tenkan',
    Kijun: 'out-kijun',
    SenkouA: 'out-senkou-a',
    SenkouB: 'out-senkou-b',
  },
  MACD: { Main: 'out-main', Signal: 'out-signal' },
  Stochastic: { Main: 'out-main', Signal: 'out-signal' },
  BollingerBands: { Base: 'out-base', Upper: 'out-upper', Lower: 'out-lower' },
};

function bufferFromOutputHandle(componentType: string, handleId: string | undefined): string {
  const mapping = INDICATOR_OUTPUT_HANDLES[componentType] ?? {};
  const match = Object.entries(mapping).find(([, handle]) => handle === handleId);
  return match?.[0] ?? 'Main';
}

function outputHandleForBuffer(componentType: string, buffer: string | undefined): string {
  const mapping = INDICATOR_OUTPUT_HANDLES[componentType] ?? {};
  if (buffer && mapping[buffer]) return mapping[buffer];

  const catalog = getComponentCatalogItem(componentType as ComponentTypeId);
  return catalog.outputs.find((port) => port.id === 'out-series')?.id ??
    catalog.outputs.find((port) => port.id === 'out-main')?.id ??
    catalog.outputs[0]?.id ??
    'out-series';
}

function buildOperandFromSourceEdge(
  edge: VisualGraphEdge | undefined,
  nodeMap: Map<string, VisualGraphNode>,
  fallbackConstant?: number
): OperandRef {
  if (!edge) {
    return {
      kind: 'constant',
      constantValue: fallbackConstant ?? 0,
    };
  }
  const srcNode = nodeMap.get(edge.source);
  if (!srcNode) {
    return { kind: 'constant', constantValue: fallbackConstant ?? 0 };
  }
  if (srcNode.data.componentType === 'PriceAction') {
    const field = String(srcNode.data.params.priceField ?? 'CLOSE') as 'CLOSE' | 'OPEN' | 'HIGH' | 'LOW';
    const shift = Number(srcNode.data.params.shift ?? 1);
    return { kind: 'price', priceField: field, shift };
  }
  return {
    kind: 'indicator',
    indicatorId: srcNode.data.linkedIndicatorId ?? srcNode.id,
    buffer: bufferFromOutputHandle(srcNode.data.componentType, edge.sourceHandle),
    shift: 1,
  };
}

function buildRuleSubtree(
  nodeId: string,
  nodeMap: Map<string, VisualGraphNode>,
  incomingByTarget: Map<string, VisualGraphEdge[]>,
  visited = new Set<string>()
): LogicGroupNode | ConditionExpression | null {
  if (visited.has(nodeId)) return null;
  visited.add(nodeId);

  const node = nodeMap.get(nodeId);
  if (!node) return null;

  const incoming = incomingByTarget.get(nodeId) ?? [];

  if (LOGIC_GATE_TYPES.has(node.data.componentType)) {
    const children: Array<LogicGroupNode | ConditionExpression> = [];
    for (const edge of incoming) {
      const child = buildRuleSubtree(edge.source, nodeMap, incomingByTarget, new Set(visited));
      if (child) children.push(child);
    }
    return {
      id: node.id,
      nodeType: 'group',
      operator: node.data.componentType as LogicOperatorKind,
      label: node.data.label,
      children,
    };
  }

  if (node.data.componentType === 'CandleCondition') {
    return {
      id: node.id,
      nodeType: 'comparison',
      operator: 'GT',
      label: node.data.label,
      left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
      right: { kind: 'price', priceField: 'OPEN', shift: 1 },
      conditionKind: 'CANDLE_PATTERN',
      conditionParams: { ...node.data.params },
    };
  }

  if (node.data.componentType === 'BreakoutCondition') {
    return {
      id: node.id,
      nodeType: 'comparison',
      operator: 'GT',
      label: node.data.label,
      left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
      right: { kind: 'price', priceField: 'OPEN', shift: 1 },
      conditionKind: 'DONCHIAN_BREAKOUT',
      conditionParams: { ...node.data.params },
    };
  }

  if (COMPARISON_TYPES.has(node.data.componentType)) {
    const edgeA = incoming.find((e) => e.targetHandle === 'in-a') ?? incoming[0];
    const edgeB = incoming.find((e) => e.targetHandle === 'in-b') ?? incoming[1];
    const threshold = Number(node.data.params.threshold ?? node.data.params.lower ?? 0);
    const left = buildOperandFromSourceEdge(edgeA, nodeMap, 0);
    const right = edgeB
      ? buildOperandFromSourceEdge(edgeB, nodeMap, threshold)
      : { kind: 'constant' as const, constantValue: threshold };

    return {
      id: node.id,
      nodeType: 'comparison',
      operator: node.data.componentType as ComparisonOperatorKind,
      label: node.data.label,
      left,
      right,
      upperBound:
        node.data.componentType === 'BETWEEN'
          ? { kind: 'constant', constantValue: Number(node.data.params.upper ?? 70) }
          : undefined,
    };
  }

  return null;
}

export function visualGraphToSpec(
  baseSpec: StrategySpecification,
  graph: VisualGraphState
): StrategySpecification {
  const next: StrategySpecification = JSON.parse(JSON.stringify(baseSpec));
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const incomingByTarget = new Map<string, VisualGraphEdge[]>();
  for (const edge of graph.edges) {
    const arr = incomingByTarget.get(edge.target) ?? [];
    arr.push(edge);
    incomingByTarget.set(edge.target, arr);
  }

  // Synchronize Indicator definitions directly from indicator nodes
  const nextIndicators: IndicatorDefinitionSpec[] = [];
  for (const node of graph.nodes) {
    if (INDICATOR_TYPES.has(node.data.componentType) && node.data.componentType !== 'PriceAction') {
      const catalog = getComponentCatalogItem(node.data.componentType);
      const tf = (node.data.params.timeframe ?? node.data.timeframe ?? 'CURRENT') as TimeframeCode | 'CURRENT';
      nextIndicators.push({
        id: node.data.linkedIndicatorId ?? node.id,
        kind: node.data.componentType as IndicatorKind,
        label: node.data.label,
        timeframe: tf,
        params: { ...node.data.params },
        outputBuffers: catalog.defaultOutputBuffers.length ? catalog.defaultOutputBuffers : ['Main'],
      });
    }
  }
  next.indicators = nextIndicators;

  // Extract BUY, SELL, Confirmation, Exit, SL, TP nodes if wired in graph
  const buyNode = graph.nodes.find((n) => n.data.componentType === 'BUY_SIGNAL');
  const sellNode = graph.nodes.find((n) => n.data.componentType === 'SELL_SIGNAL');
  const confirmNode = graph.nodes.find((n) => n.data.componentType === 'ENTRY_CONFIRMATION');
  const exitNode = graph.nodes.find((n) => n.data.componentType === 'EXIT_CONDITION');
  const slNode = graph.nodes.find((n) => n.data.componentType === 'STOP_LOSS_RULE');
  const tpNode = graph.nodes.find((n) => n.data.componentType === 'TAKE_PROFIT_RULE');
  const smartRiskNode = graph.nodes.find((n) => n.data.componentType === 'SmartTakeProfitStopLoss');
  const dynamicLotNode = graph.nodes.find((n) => n.data.componentType === 'DynamicLotSizing');
  const breakevenNode = graph.nodes.find((n) => n.data.componentType === 'BreakevenTrigger');

  if (buyNode) {
    const incoming = incomingByTarget.get(buyNode.id) ?? [];
    const triggerEdge = incoming.find((e) => e.targetHandle === 'in-trigger') ?? incoming[0];
    const confirmEdge = incoming.find((e) => e.targetHandle === 'in-confirm');
    if (triggerEdge) {
      const tree = buildRuleSubtree(triggerEdge.source, nodeMap, incomingByTarget);
      next.buyEntryRules = tree
        ? tree.nodeType === 'group'
          ? tree
          : { id: 'buy-root', nodeType: 'group', operator: 'AND', label: 'Buy Entry', children: [tree] }
        : { id: 'buy-root', nodeType: 'group', operator: 'AND', label: 'Buy Entry', children: [] };
    } else {
      next.buyEntryRules = { id: 'buy-root', nodeType: 'group', operator: 'AND', label: 'Buy Entry', children: [] };
    }
    if (confirmEdge) {
      const confirmTargetNode = nodeMap.get(confirmEdge.source);
      if (confirmTargetNode?.data.componentType === 'ENTRY_CONFIRMATION') {
        const cIncoming = incomingByTarget.get(confirmTargetNode.id) ?? [];
        if (cIncoming[0]) {
          const cTree = buildRuleSubtree(cIncoming[0].source, nodeMap, incomingByTarget);
          next.confirmationRules = cTree
            ? cTree.nodeType === 'group'
              ? cTree
              : { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [cTree] }
            : { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [] };
        } else {
          next.confirmationRules = { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [] };
        }
      } else {
        const cTree = buildRuleSubtree(confirmEdge.source, nodeMap, incomingByTarget);
        next.confirmationRules = cTree
          ? cTree.nodeType === 'group'
            ? cTree
            : { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [cTree] }
          : { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [] };
      }
    }
  }

  if (!buyNode) {
    next.buyEntryRules = { id: 'buy-root', nodeType: 'group', operator: 'AND', label: 'Buy Entry', children: [] };
  }

  if (sellNode) {
    const incoming = incomingByTarget.get(sellNode.id) ?? [];
    const triggerEdge = incoming.find((e) => e.targetHandle === 'in-trigger') ?? incoming[0];
    const tree = triggerEdge
      ? buildRuleSubtree(triggerEdge.source, nodeMap, incomingByTarget)
      : null;
    next.sellEntryRules = tree
      ? tree.nodeType === 'group'
        ? tree
        : { id: 'sell-root', nodeType: 'group', operator: 'AND', label: 'Sell Entry', children: [tree] }
      : { id: 'sell-root', nodeType: 'group', operator: 'AND', label: 'Sell Entry', children: [] };
  } else {
    // Removing a direction's action node must also remove its stale rule tree.
    next.sellEntryRules = { id: 'sell-root', nodeType: 'group', operator: 'AND', label: 'Sell Entry', children: [] };
  }

  if (confirmNode) {
    next.eaConfig.requireEntryConfirmation = Boolean(confirmNode.data.params.required ?? true);
  } else {
    next.confirmationRules = { id: 'confirm-root', nodeType: 'group', operator: 'AND', children: [] };
    next.eaConfig.requireEntryConfirmation = false;
  }

  if (exitNode) {
    const incoming = incomingByTarget.get(exitNode.id) ?? [];
    if (incoming[0]) {
      const eTree = buildRuleSubtree(incoming[0].source, nodeMap, incomingByTarget);
      if (eTree) {
        next.exitRules =
          eTree.nodeType === 'group'
            ? eTree
            : { id: 'exit-root', nodeType: 'group', operator: 'OR', label: 'Exit Rules', children: [eTree] };
      }
    }
  }

  if (!exitNode) {
    next.exitRules = { id: 'exit-root', nodeType: 'group', operator: 'OR', label: 'Exit Rules', children: [] };
  }

  if (slNode) {
    const slMode = String(slNode.data.params.mode ?? 'FIXED_PIPS');
    if (slMode === 'FIXED_PIPS' || slMode === 'ATR_MULTIPLE' || slMode === 'SWING') {
      next.eaConfig.positionManagement.stopLossMode = slMode;
    }
    next.eaConfig.positionManagement.stopLossValue = Number(slNode.data.params.value ?? 35);
  }

  if (tpNode) {
    const tpMode = String(tpNode.data.params.mode ?? 'FIXED_PIPS');
    if (tpMode === 'FIXED_PIPS' || tpMode === 'RISK_REWARD' || tpMode === 'ATR_MULTIPLE') {
      next.eaConfig.positionManagement.takeProfitMode = tpMode;
    }
    next.eaConfig.positionManagement.takeProfitValue = Number(tpNode.data.params.value ?? 70);
  }

  if (!slNode && !smartRiskNode) {
    next.eaConfig.positionManagement.stopLossMode = 'NONE';
  }
  if (!tpNode && !smartRiskNode) {
    next.eaConfig.positionManagement.takeProfitMode = 'NONE';
  }

  if (smartRiskNode) {
    const slMode = String(smartRiskNode.data.params.stopLossMode ?? 'ATR_MULTIPLE');
    const tpMode = String(smartRiskNode.data.params.takeProfitMode ?? 'RISK_REWARD');
    if (slMode === 'FIXED_PIPS' || slMode === 'ATR_MULTIPLE' || slMode === 'SWING') {
      next.eaConfig.positionManagement.stopLossMode = slMode;
    }
    if (tpMode === 'FIXED_PIPS' || tpMode === 'RISK_REWARD' || tpMode === 'ATR_MULTIPLE') {
      next.eaConfig.positionManagement.takeProfitMode = tpMode;
    }
    next.eaConfig.positionManagement.stopLossValue = Number(smartRiskNode.data.params.stopLossValue ?? 2);
    next.eaConfig.positionManagement.takeProfitValue = Number(smartRiskNode.data.params.takeProfitValue ?? 2);
  }

  if (dynamicLotNode) {
    const sizingMode = String(dynamicLotNode.data.params.sizingMode ?? 'PERCENT_RISK');
    if (sizingMode === 'FIXED_LOTS' || sizingMode === 'PERCENT_RISK' || sizingMode === 'EQUITY_RATIO') {
      next.eaConfig.riskManagement.sizingMode = sizingMode;
    }
    next.eaConfig.riskManagement.fixedLots = Number(dynamicLotNode.data.params.fixedLots ?? 0.1);
    next.eaConfig.riskManagement.riskPercentPerTrade = Number(dynamicLotNode.data.params.riskPercent ?? 0.5);
    next.eaConfig.riskManagement.equityPerLotUnit = Number(dynamicLotNode.data.params.equityPerLotUnit ?? 1000);
  }

  if (breakevenNode) {
    next.eaConfig.positionManagement.breakEvenEnabled = Boolean(breakevenNode.data.params.enabled ?? true);
    next.eaConfig.positionManagement.breakEvenTriggerPips = Number(breakevenNode.data.params.triggerPips ?? 25);
    next.eaConfig.positionManagement.breakEvenOffsetPips = Number(breakevenNode.data.params.offsetPips ?? 2);
  }

  if (buyNode && sellNode) {
    next.direction = 'BOTH';
  } else if (sellNode && !buyNode) {
    next.direction = 'SHORT_ONLY';
  } else if (buyNode && !sellNode) {
    next.direction = 'LONG_ONLY';
  }

  next.sourceAssociations.lastSyncedSpecHash = computeSpecHash(next);
  return next;
}

export function specToVisualGraph(spec: StrategySpecification): VisualGraphState {
  const nodes: VisualGraphNode[] = [];
  const edges: VisualGraphEdge[] = [];

  // 1. Place Indicator nodes in column 0
  spec.indicators.forEach((ind, idx) => {
    const cat = getComponentCatalogItem(ind.kind);
    nodes.push({
      id: ind.id,
      type: 'strategyNode',
      position: { x: 60, y: 60 + idx * 155 },
      data: {
        componentType: ind.kind,
        category: cat.category,
        label: ind.label,
        timeframe: ind.timeframe,
        linkedIndicatorId: ind.id,
        params: { ...ind.params, timeframe: ind.timeframe },
      },
    });
  });

  let compRow = 0;
  let gateRow = 0;

  function materializeRule(node: LogicGroupNode | ConditionExpression, targetId: string, targetHandle: string) {
    if (node.nodeType === 'group') {
      const gateId = node.id || `gate-${gateRow}`;
      if (!nodes.some((n) => n.id === gateId)) {
        const cat = getComponentCatalogItem(node.operator);
        nodes.push({
          id: gateId,
          type: 'strategyNode',
          position: { x: 650, y: 120 + gateRow * 180 },
          data: {
            componentType: node.operator,
            category: cat.category,
            label: node.label || `${node.operator} Gate`,
            params: {},
          },
        });
        gateRow += 1;
      }
      edges.push({
        id: `edge-${gateId}-${targetId}`,
        source: gateId,
        sourceHandle: 'out-bool',
        target: targetId,
        targetHandle,
        animated: true,
      });
      node.children.forEach((child, idx) => {
        materializeRule(child, gateId, idx === 0 ? 'in-1' : 'in-2');
      });
      return;
    }

    const compId = node.id || `comp-${compRow}`;
    if (!nodes.some((n) => n.id === compId)) {
      const componentType =
        node.conditionKind === 'CANDLE_PATTERN'
          ? 'CandleCondition'
          : node.conditionKind === 'DONCHIAN_BREAKOUT'
            ? 'BreakoutCondition'
            : node.operator;
      const cat = getComponentCatalogItem(componentType as ComponentTypeId);
      const params: Record<string, number | string | boolean> = {
        ...(node.conditionParams ?? {}),
      };
      if (!node.conditionKind && node.right?.kind === 'constant') {
        params.threshold = node.right.constantValue ?? 0;
      }
      if (!node.conditionKind && node.operator === 'BETWEEN') {
        params.lower = node.right?.constantValue ?? 30;
        params.upper = node.upperBound?.constantValue ?? 70;
      }
      nodes.push({
        id: compId,
        type: 'strategyNode',
        position: { x: 350, y: 80 + compRow * 150 },
        data: {
          componentType,
          category: cat.category,
          label: node.label,
          params,
        },
      });
      compRow += 1;
    }

    const materializeOperandEdge = (
      operand: OperandRef | undefined,
      targetHandle: 'in-a' | 'in-b',
      side: 'a' | 'b'
    ) => {
      if (!operand || node.conditionKind) return;

      if (operand.kind === 'indicator' && operand.indicatorId) {
        const indicatorNode = nodes.find((candidate) => candidate.id === operand.indicatorId);
        if (!indicatorNode) return;
        edges.push({
          id: `edge-${operand.indicatorId}-${compId}-${side}`,
          source: operand.indicatorId,
          sourceHandle: outputHandleForBuffer(
            indicatorNode.data.componentType,
            operand.buffer
          ),
          target: compId,
          targetHandle,
          animated: true,
        });
        return;
      }

      if (operand.kind === 'price') {
        const priceNodeId = `${compId}-price-${side}`;
        const priceField = operand.priceField ?? 'CLOSE';
        if (!nodes.some((candidate) => candidate.id === priceNodeId)) {
          const priceCatalog = getComponentCatalogItem('PriceAction');
          nodes.push({
            id: priceNodeId,
            type: 'strategyNode',
            position: { x: 60, y: 60 + nodes.filter((candidate) => candidate.data.componentType === 'PriceAction').length * 125 },
            data: {
              componentType: 'PriceAction',
              category: priceCatalog.category,
              label: `${priceField} Price`,
              params: {
                priceField,
                shift: operand.shift ?? 1,
              },
            },
          });
        }
        edges.push({
          id: `edge-${priceNodeId}-${compId}-${side}`,
          source: priceNodeId,
          sourceHandle: 'out-series',
          target: compId,
          targetHandle,
          animated: true,
        });
      }
    };

    materializeOperandEdge(node.left, 'in-a', 'a');
    materializeOperandEdge(node.right, 'in-b', 'b');
    edges.push({
      id: `edge-${compId}-${targetId}-${targetHandle}`,
      source: compId,
      sourceHandle: 'out-bool',
      target: targetId,
      targetHandle,
      animated: true,
    });
  }

  if (spec.projectType !== 'indicator') {
    const buySignalId = 'action-buy';
    if (spec.direction !== 'SHORT_ONLY' && spec.buyEntryRules.children.length > 0) {
      nodes.push({
        id: buySignalId,
        type: 'strategyNode',
        position: { x: 940, y: 200 },
        data: {
          componentType: 'BUY_SIGNAL',
          category: 'Trading Conditions',
          label: 'BUY Order Execution',
          params: { riskLots: spec.eaConfig.riskManagement.fixedLots },
        },
      });
      materializeRule(spec.buyEntryRules, buySignalId, 'in-trigger');

      if (spec.confirmationRules.children.length > 0) {
        const confirmId = 'gate-entry-confirm';
        nodes.push({
          id: confirmId,
          type: 'strategyNode',
          position: { x: 650, y: 430 },
          data: {
            componentType: 'ENTRY_CONFIRMATION',
            category: 'Trading Conditions',
            label: 'Entry Confirmation',
            params: { required: spec.eaConfig.requireEntryConfirmation },
          },
        });
        edges.push({
          id: `edge-confirm-buy`,
          source: confirmId,
          sourceHandle: 'out-bool',
          target: buySignalId,
          targetHandle: 'in-confirm',
        });
        materializeRule(spec.confirmationRules.children[0], confirmId, 'in-cond');
      }

      if (spec.eaConfig.positionManagement.stopLossMode !== 'NONE') {
        nodes.push({
          id: 'risk-sl',
          type: 'strategyNode',
          position: { x: 1220, y: 130 },
          data: {
            componentType: 'STOP_LOSS_RULE',
            category: 'Trading Conditions',
            label: `Stop Loss (${spec.eaConfig.positionManagement.stopLossValue})`,
            params: {
              mode: spec.eaConfig.positionManagement.stopLossMode,
              value: spec.eaConfig.positionManagement.stopLossValue,
            },
          },
        });
        edges.push({
          id: 'edge-buy-sl',
          source: buySignalId,
          sourceHandle: 'out-signal',
          target: 'risk-sl',
          targetHandle: 'in-signal',
        });
      }

      if (spec.eaConfig.positionManagement.takeProfitMode !== 'NONE') {
        nodes.push({
          id: 'risk-tp',
          type: 'strategyNode',
          position: { x: 1220, y: 290 },
          data: {
            componentType: 'TAKE_PROFIT_RULE',
            category: 'Trading Conditions',
            label: `Take Profit (${spec.eaConfig.positionManagement.takeProfitValue})`,
            params: {
              mode: spec.eaConfig.positionManagement.takeProfitMode,
              value: spec.eaConfig.positionManagement.takeProfitValue,
            },
          },
        });
        edges.push({
          id: 'edge-buy-tp',
          source: buySignalId,
          sourceHandle: 'out-signal',
          target: 'risk-tp',
          targetHandle: 'in-signal',
        });
      }
    }

    if (spec.direction !== 'LONG_ONLY' && spec.sellEntryRules.children.length > 0) {
      const sellSignalId = 'action-sell';
      nodes.push({
        id: sellSignalId,
        type: 'strategyNode',
        position: { x: 940, y: 460 },
        data: {
          componentType: 'SELL_SIGNAL',
          category: 'Trading Conditions',
          label: 'SELL Order Execution',
          params: { riskLots: spec.eaConfig.riskManagement.fixedLots },
        },
      });
      materializeRule(spec.sellEntryRules, sellSignalId, 'in-trigger');
    }
  }

  return {
    nodes,
    edges,
    viewport: { x: 20, y: 20, zoom: 0.85 },
  };
}

export function autoLayoutVisualGraph(graph: VisualGraphState): VisualGraphState {
  const columnForType = (type: string): number => {
    if (INDICATOR_TYPES.has(type)) return 0;
    if (COMPARISON_TYPES.has(type)) return 1;
    if (LOGIC_GATE_TYPES.has(type)) return 2;
    if (type === 'ENTRY_CONFIRMATION') return 2;
    if (type === 'BUY_SIGNAL' || type === 'SELL_SIGNAL' || type === 'EXIT_CONDITION') return 3;
    if (TRADING_ACTION_TYPES.has(type)) return 4;
    return 1;
  };

  const columnRows: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  const updatedNodes = graph.nodes.map((node) => {
    const col = columnForType(node.data.componentType);
    const row = columnRows[col] ?? 0;
    columnRows[col] = row + 1;
    return {
      ...node,
      position: {
        x: 60 + col * 290,
        y: 60 + row * 165,
      },
    };
  });

  return {
    ...graph,
    nodes: updatedNodes,
  };
}

export function duplicateVisualNodes(
  graph: VisualGraphState,
  selectedNodeIds: string[],
  offset = { x: 40, y: 40 }
): { nextGraph: VisualGraphState; newNodeIds: string[] } {
  if (selectedNodeIds.length === 0) return { nextGraph: graph, newNodeIds: [] };
  const selectedSet = new Set(selectedNodeIds);
  const idMap = new Map<string, string>();
  const suffix = Date.now().toString(36).slice(-4);
  const newNodes: VisualGraphNode[] = [];

  for (const node of graph.nodes) {
    if (!selectedSet.has(node.id)) continue;
    const newId = `${node.id}-copy-${suffix}`;
    idMap.set(node.id, newId);
    newNodes.push({
      ...node,
      id: newId,
      position: { x: node.position.x + offset.x, y: node.position.y + offset.y },
      data: {
        ...node.data,
        label: `${node.data.label} (Copy)`,
        linkedIndicatorId: node.data.linkedIndicatorId ? newId : undefined,
      },
    });
  }

  const newEdges: VisualGraphEdge[] = [];
  for (const edge of graph.edges) {
    const newSrc = idMap.get(edge.source);
    const newTgt = idMap.get(edge.target);
    if (newSrc && newTgt) {
      newEdges.push({
        ...edge,
        id: `${edge.id}-copy-${suffix}`,
        source: newSrc,
        target: newTgt,
      });
    }
  }

  return {
    nextGraph: {
      ...graph,
      nodes: [...graph.nodes, ...newNodes],
      edges: [...graph.edges, ...newEdges],
    },
    newNodeIds: Array.from(idMap.values()),
  };
}
