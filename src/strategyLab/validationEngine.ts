import { isValidNodeConnection } from './graphSync';
import { COMPONENT_CATALOG_MAP } from './componentCatalog';
import { computeSpecHash, validateSpecAgainstSchema } from './schema';
import {
  StrategyLabProject,
  TimeframeCode,
  ValidationIssue,
  ValidationReport,
} from './types';

const VALID_TIMEFRAMES = new Set<TimeframeCode>(['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']);

function checkStaticMql5Syntax(
  source: string,
  projectType: 'strategy' | 'expert-advisor' | 'indicator',
  filePath: string
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const trimmed = source.trim();

  if (!trimmed) {
    issues.push({
      id: 'mql5-empty',
      layer: 'staticCode',
      severity: 'error',
      code: 'MQL5_EMPTY_SOURCE',
      message: 'MQL5 source file is empty.',
      filePath,
      line: 1,
    });
    return issues;
  }

  // Lex source before structural checks so comments and literals are ignored.
  let braceBalance = 0;
  let parenBalance = 0;
  let state: 'code' | 'line-comment' | 'block-comment' | 'string' | 'character' = 'code';
  let escaped = false;
  let stateStartLine = 1;
  let lineNumber = 1;
  const lines = source.split(/\r?\n/);

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (state === 'line-comment') {
      if (ch === '\n') state = 'code';
    } else if (state === 'block-comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 1;
      }
    } else if (state === 'string' || state === 'character') {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if ((state === 'string' && ch === '"') || (state === 'character' && ch === "'")) state = 'code';
      else if (ch === '\n') {
        issues.push({
          id: 'mql5-literal-newline-' + stateStartLine,
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_UNTERMINATED_LITERAL',
          message: 'String or character literal opened on line ' + stateStartLine + ' is not closed before the line ends.',
          filePath,
          line: stateStartLine,
        });
        state = 'code';
        escaped = false;
      }
    } else if (ch === '/' && next === '/') {
      state = 'line-comment';
      i += 1;
    } else if (ch === '/' && next === '*') {
      state = 'block-comment';
      stateStartLine = lineNumber;
      i += 1;
    } else if (ch === '"') {
      state = 'string';
      stateStartLine = lineNumber;
      escaped = false;
    } else if (ch === "'") {
      state = 'character';
      stateStartLine = lineNumber;
      escaped = false;
    } else if (ch === '{') braceBalance += 1;
    else if (ch === '}') {
      braceBalance -= 1;
      if (braceBalance < 0) {
        issues.push({
          id: 'mql5-brace-neg-' + lineNumber,
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_UNBALANCED_BRACES',
          message: "Unexpected closing brace '}' on line " + lineNumber + '.',
          filePath,
          line: lineNumber,
        });
        braceBalance = 0;
      }
    } else if (ch === '(') parenBalance += 1;
    else if (ch === ')') {
      parenBalance -= 1;
      if (parenBalance < 0) {
        issues.push({
          id: 'mql5-paren-neg-' + lineNumber,
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_UNBALANCED_PARENS',
          message: "Unexpected closing parenthesis ')' on line " + lineNumber + '.',
          filePath,
          line: lineNumber,
        });
        parenBalance = 0;
      }
    }

    if (ch === '\n') lineNumber += 1;
  }

  if (state === 'block-comment') {
    issues.push({
      id: 'mql5-unclosed-comment',
      layer: 'staticCode',
      severity: 'error',
      code: 'MQL5_UNTERMINATED_COMMENT',
      message: 'Block comment opened on line ' + stateStartLine + ' is not closed.',
      filePath,
      line: stateStartLine,
    });
  } else if (state === 'string' || state === 'character') {
    issues.push({
      id: 'mql5-unclosed-literal-' + stateStartLine,
      layer: 'staticCode',
      severity: 'error',
      code: 'MQL5_UNTERMINATED_LITERAL',
      message: 'String or character literal opened on line ' + stateStartLine + ' is not closed.',
      filePath,
      line: stateStartLine,
    });
  }

  if (braceBalance !== 0) {
    issues.push({
      id: 'mql5-brace-eof',
      layer: 'staticCode',
      severity: 'error',
      code: 'MQL5_UNCLOSED_BLOCK',
      message: "Unclosed '{' block detected (" + braceBalance + ' unclosed brace(s) at EOF).',
      filePath,
      line: lines.length,
    });
  }

  if (parenBalance !== 0) {
    issues.push({
      id: 'mql5-paren-eof',
      layer: 'staticCode',
      severity: 'error',
      code: 'MQL5_UNBALANCED_PARENS',
      message: 'Unbalanced parentheses across file (balance=' + parenBalance + ').',
      filePath,
      line: lines.length,
    });
  }

  if (projectType === 'indicator') {
    if (!source.includes('#property indicator_')) {
      issues.push({
        id: 'mql5-ind-prop',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_MISSING_INDICATOR_PROPERTY',
        message: 'MQL5 indicator requires #property indicator_chart_window or indicator_separate_window.',
        filePath,
        line: 1,
      });
    }
    if (!/\bint\s+OnCalculate\s*\(/.test(source)) {
      issues.push({
        id: 'mql5-oncalculate',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_MISSING_ONCALCULATE',
        message: 'MQL5 custom indicator must define OnCalculate(...).',
        filePath,
      });
    }
    if (!source.includes('SetIndexBuffer(')) {
      issues.push({
        id: 'mql5-setindexbuffer',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_MISSING_SETINDEXBUFFER',
        message: 'MQL5 custom indicator must bind at least one buffer via SetIndexBuffer(...).',
        filePath,
      });
    }
    const declaredBuffers = source.match(/#property\s+indicator_buffers\s+(\d+)/);
    const declaredPlots = source.match(/#property\s+indicator_plots\s+(\d+)/);
    if (declaredBuffers && declaredPlots && declaredBuffers[1] !== declaredPlots[1]) {
      issues.push({
        id: 'mql5-buffer-plot-count',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_BUFFER_PLOT_COUNT_MISMATCH',
        message: 'Indicator buffer and plot counts must match for the generated one-buffer-per-plot layout.',
        filePath,
      });
    }
    if (declaredBuffers) {
      const expectedCount = Number(declaredBuffers[1]);
      const bindings = [...source.matchAll(/SetIndexBuffer\(\s*(\d+)\s*,\s*ExtBuffer(\d+)\s*,\s*INDICATOR_DATA\s*\)/g)];
      const boundIndexes = new Set<number>();
      for (const binding of bindings) {
        const plotIndex = Number(binding[1]);
        const variableIndex = Number(binding[2]);
        if (plotIndex !== variableIndex || plotIndex >= expectedCount || boundIndexes.has(plotIndex)) {
          issues.push({
            id: 'mql5-buffer-binding-' + plotIndex,
            layer: 'staticCode',
            severity: 'error',
            code: 'MQL5_BUFFER_BINDING_INVALID',
            message: 'Each indicator buffer must be bound exactly once to the matching zero-based plot index.',
            filePath,
          });
        }
        boundIndexes.add(plotIndex);
      }
      if (boundIndexes.size !== expectedCount || Array.from({ length: expectedCount }, (_, index) => index).some((index) => !boundIndexes.has(index))) {
        issues.push({
          id: 'mql5-buffer-binding-incomplete',
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_BUFFER_BINDING_INCOMPLETE',
          message: 'Every declared indicator buffer must have one matching SetIndexBuffer binding.',
          filePath,
        });
      }
    }
    if (/\bExtMtfHandle\b/.test(source)) {
      if (!/CopyBuffer\(\s*ExtMtfHandle\s*,/.test(source)) {
        issues.push({
          id: 'mql5-mtf-copybuffer',
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_MTF_BUFFER_NOT_COPIED',
          message: 'MTF indicator handle is declared but its data is never copied into a calculation buffer.',
          filePath,
        });
      }
      if (!/iBarShift\(\s*_Symbol\s*,/.test(source)) {
        issues.push({
          id: 'mql5-mtf-alignment',
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_MTF_TIME_ALIGNMENT_MISSING',
          message: 'MTF indicator values must be aligned to chart bars using their timestamps.',
          filePath,
        });
      }
      if (!/mtfShift\s*\+\s*1/.test(source)) {
        issues.push({
          id: 'mql5-mtf-closed-bar',
          layer: 'staticCode',
          severity: 'error',
          code: 'MQL5_MTF_CLOSED_BAR_OFFSET_MISSING',
          message: 'MTF mapping must use the previous completed higher-timeframe bar to avoid future-data leakage.',
          filePath,
        });
      }
    }
  } else {
    if (!/\bint\s+OnInit\s*\(/.test(source)) {
      issues.push({
        id: 'mql5-oninit',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_MISSING_ONINIT',
        message: 'MQL5 Expert Advisor requires int OnInit().',
        filePath,
      });
    }
    if (!/\bvoid\s+OnTick\s*\(/.test(source)) {
      issues.push({
        id: 'mql5-ontick',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL5_MISSING_ONTICK',
        message: 'MQL5 Expert Advisor requires void OnTick().',
        filePath,
      });
    }
    if (/\b(OrderSend\s*\(|iMA\s*\()/.test(source) && /\b(Ask|Bid)\b(?!_)/.test(source) && !source.includes('SymbolInfoDouble')) {
      issues.push({
        id: 'mql4-legacy-price',
        layer: 'staticCode',
        severity: 'error',
        code: 'MQL4_LEGACY_SYMBOL',
        message: 'Use MQL5 SymbolInfoDouble(_Symbol, SYMBOL_ASK/SYMBOL_BID) rather than legacy MQL4 Ask/Bid globals.',
        filePath,
      });
    }
  }

  return issues;
}

export function validateProject(project: StrategyLabProject): ValidationReport {
  const spec = project.spec;
  const specHash = computeSpecHash(spec);

  // Layer 1: Specification Validation
  const schemaResult = validateSpecAgainstSchema(spec);
  const specIssues: ValidationIssue[] = schemaResult.errors.map((err, idx) => ({
    id: `spec-${idx}`,
    layer: 'specification',
    severity: 'error',
    code: 'SPEC_SCHEMA_VIOLATION',
    message: `${err.path}: ${err.message}`,
  }));

  // Layer 2: Logical Consistency Validation
  const logicalIssues: ValidationIssue[] = [];
  const integrationNodes = project.visualGraph.nodes.filter(
    (node) => COMPONENT_CATALOG_MAP[node.data.componentType]?.implementationStatus === 'requires_integration'
  );
  for (const node of integrationNodes) {
    const catalog = COMPONENT_CATALOG_MAP[node.data.componentType];
    logicalIssues.push({
      id: `integration-required-${node.id}`,
      layer: 'logical',
      severity: 'error',
      code: 'NODE_REQUIRES_INTEGRATION',
      message: `"${node.data.label}" is a design-stage block. ${catalog.implementationNote ?? 'Its required integration is not connected.'} It cannot be included in a compile-ready MQL5 build yet.`,
      nodeId: node.id,
    });
  }
  const indicatorIds = new Set(spec.indicators.map((i) => i.id));

  // Check timeframes & parameter bounds
  for (const ind of spec.indicators) {
    if (ind.timeframe !== 'CURRENT' && !VALID_TIMEFRAMES.has(ind.timeframe)) {
      logicalIssues.push({
        id: `ind-tf-${ind.id}`,
        layer: 'logical',
        severity: 'error',
        code: 'INVALID_TIMEFRAME',
        message: `Indicator "${ind.label}" references invalid timeframe "${ind.timeframe}".`,
        nodeId: ind.id,
      });
    }
    const period = Number(ind.params.period ?? 1);
    if (!Number.isFinite(period) || period < 1 || period > 1000) {
      logicalIssues.push({
        id: `ind-period-${ind.id}`,
        layer: 'logical',
        severity: 'error',
        code: 'INVALID_PARAMETER_BOUNDS',
        message: `Indicator "${ind.label}" has invalid period (${period}). Period must be between 1 and 1000.`,
        nodeId: ind.id,
      });
    }
  }

  // Check missing entry or exit rules for EAs/strategies
  if (spec.projectType !== 'indicator') {
    const hasBuy = spec.buyEntryRules.children.length > 0;
    const hasSell = spec.sellEntryRules.children.length > 0;
    if (!hasBuy && !hasSell) {
      logicalIssues.push({
        id: 'logic-missing-entry',
        layer: 'logical',
        severity: 'error',
        code: 'MISSING_ENTRY_CONDITION',
        message: 'Strategy/EA has neither Buy entry rules nor Sell entry rules configured.',
      });
    }
    const hasSl = spec.eaConfig.positionManagement.stopLossMode !== 'NONE';
    const hasTp = spec.eaConfig.positionManagement.takeProfitMode !== 'NONE';
    const hasExitRule = spec.exitRules.children.length > 0;
    if (!hasSl && !hasTp && !hasExitRule) {
      logicalIssues.push({
        id: 'logic-missing-exit',
        layer: 'logical',
        severity: 'warning',
        code: 'MISSING_EXIT_PROTECTION',
        message: 'No Stop-Loss, Take-Profit, or programmatic Exit rule configured. Positions risk remaining open indefinitely.',
      });
    }

    if (spec.eaConfig.riskManagement.sizingMode === 'PERCENT_RISK' && spec.eaConfig.riskManagement.riskPercentPerTrade > 10) {
      logicalIssues.push({
        id: 'logic-high-risk',
        layer: 'logical',
        severity: 'warning',
        code: 'EXCESSIVE_RISK_PER_TRADE',
        message: `Risk per trade (${spec.eaConfig.riskManagement.riskPercentPerTrade}%) exceeds standard 10% threshold.`,
      });
    }
  } else {
    if (spec.indicatorBuilder.buffers.length === 0) {
      logicalIssues.push({
        id: 'ind-no-buffers',
        layer: 'logical',
        severity: 'error',
        code: 'MISSING_INDICATOR_BUFFERS',
        message: 'Custom indicator requires at least one plotted output buffer.',
      });
    }
    if (!spec.indicatorBuilder.formulaExpression.trim()) {
      logicalIssues.push({
        id: 'ind-no-formula',
        layer: 'logical',
        severity: 'error',
        code: 'MISSING_INDICATOR_FORMULA',
        message: 'Custom indicator calculation formula cannot be empty.',
      });
    }
  }

  // Validate graph edge compatibility, cycles, and unreachable nodes
  for (const edge of project.visualGraph.edges) {
    const others = project.visualGraph.edges.filter((e) => e.id !== edge.id);
    const check = isValidNodeConnection(project.visualGraph.nodes, others, edge);
    if (!check.valid) {
      logicalIssues.push({
        id: `edge-invalid-${edge.id}`,
        layer: 'logical',
        severity: 'error',
        code: 'GRAPH_CONNECTION_INVALID',
        message: check.reason ?? `Invalid graph connection ${edge.source} -> ${edge.target}.`,
        nodeId: edge.target,
      });
    }
  }

  // Reachability check for non-indicator strategy graphs when action nodes exist
  if (spec.projectType !== 'indicator' && project.visualGraph.nodes.length > 1) {
    const actionNodes = project.visualGraph.nodes.filter(
      (n) => n.data.componentType === 'BUY_SIGNAL' || n.data.componentType === 'SELL_SIGNAL' || n.data.componentType === 'EXIT_CONDITION'
    );
    if (actionNodes.length === 0) {
      logicalIssues.push({
        id: 'graph-no-action-node',
        layer: 'logical',
        severity: 'warning',
        code: 'GRAPH_MISSING_TRADING_ACTION',
        message: 'Visual graph has no BUY_SIGNAL, SELL_SIGNAL, or EXIT_CONDITION terminal node.',
      });
    } else {
      const reverseAdj = new Map<string, string[]>();
      for (const edge of project.visualGraph.edges) {
        const list = reverseAdj.get(edge.target) ?? [];
        list.push(edge.source);
        reverseAdj.set(edge.target, list);
      }
      const reachable = new Set<string>();
      const queue = actionNodes.map((n) => n.id);
      while (queue.length > 0) {
        const curr = queue.shift()!;
        if (reachable.has(curr)) continue;
        reachable.add(curr);
        for (const prev of reverseAdj.get(curr) ?? []) {
          queue.push(prev);
        }
      }
      for (const node of project.visualGraph.nodes) {
        if (
          !reachable.has(node.id) &&
          node.data.componentType !== 'STOP_LOSS_RULE' &&
          node.data.componentType !== 'TAKE_PROFIT_RULE'
        ) {
          logicalIssues.push({
            id: `graph-unreachable-${node.id}`,
            layer: 'logical',
            severity: 'warning',
            code: 'GRAPH_UNREACHABLE_NODE',
            message: `Visual node "${node.data.label}" is not wired into any trading signal.`,
            nodeId: node.id,
          });
        }
      }
    }
  }

  // Check rule indicator references exist
  const inspectOperands = (rule: typeof spec.buyEntryRules | typeof spec.buyEntryRules.children[number]) => {
    if (rule.nodeType === 'group') {
      rule.children.forEach(inspectOperands);
    } else {
      if (rule.left.kind === 'indicator' && rule.left.indicatorId && !indicatorIds.has(rule.left.indicatorId)) {
        logicalIssues.push({
          id: `missing-ref-${rule.id}-left`,
          layer: 'logical',
          severity: 'error',
          code: 'INVALID_INDICATOR_REFERENCE',
          message: `Condition "${rule.label}" references missing indicator "${rule.left.indicatorId}".`,
        });
      }
      if (rule.right?.kind === 'indicator' && rule.right.indicatorId && !indicatorIds.has(rule.right.indicatorId)) {
        logicalIssues.push({
          id: `missing-ref-${rule.id}-right`,
          layer: 'logical',
          severity: 'error',
          code: 'INVALID_INDICATOR_REFERENCE',
          message: `Condition "${rule.label}" references missing indicator "${rule.right.indicatorId}".`,
        });
      }
      if (rule.upperBound?.kind === 'indicator' && rule.upperBound.indicatorId && !indicatorIds.has(rule.upperBound.indicatorId)) {
        logicalIssues.push({
          id: `missing-ref-${rule.id}-upper`,
          layer: 'logical',
          severity: 'error',
          code: 'INVALID_INDICATOR_REFERENCE',
          message: `Condition "${rule.label}" references missing upper-bound indicator "${rule.upperBound.indicatorId}".`,
        });
      }
    }
  };
  inspectOperands(spec.buyEntryRules);
  inspectOperands(spec.sellEntryRules);
  inspectOperands(spec.confirmationRules);
  inspectOperands(spec.exitRules);

  // Layer 3: Static Code Validation + Spec-Source Sync Check
  const entryFile =
    project.files.find((file) => file.path === spec.sourceAssociations.entryFilePath && (file.language === 'mql5' || /\.mq5$/i.test(file.path))) ??
    project.files.find((file) => file.language === 'mql5' || /\.mq5$/i.test(file.path));
  const staticIssues: ValidationIssue[] = entryFile
    ? checkStaticMql5Syntax(entryFile.content, spec.projectType, entryFile.path)
    : [
        {
          id: 'missing-entry-file',
          layer: 'staticCode',
          severity: 'error',
          code: 'MISSING_MQL5_FILE',
          message: 'Primary MQL5 source file is missing from project.',
        },
      ];

  const specHashMatch =
    Boolean(entryFile) &&
    !entryFile?.manualOverride &&
    (entryFile?.content.includes(`MEVO_SPEC_HASH: ${specHash}`) ?? false) &&
    project.spec.sourceAssociations.lastSyncedSpecHash === specHash &&
    project.spec.sourceAssociations.syncState !== 'DRIFT_DETECTED' &&
    project.spec.sourceAssociations.syncState !== 'UNGENERATED';
  if (!specHashMatch) {
    staticIssues.push({
      id: 'spec-source-drift',
      layer: 'staticCode',
      severity: 'warning',
      code: 'SPEC_SOURCE_DRIFT',
      message: 'MQL5 source file was manually edited or predates the current Strategy Specification. Regenerate or reconcile before export.',
      filePath: entryFile?.path,
      line: 1,
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    specHash,
    specification: {
      valid: specIssues.every((i) => i.severity !== 'error'),
      issues: specIssues,
    },
    logical: {
      valid: logicalIssues.every((i) => i.severity !== 'error'),
      issues: logicalIssues,
    },
    staticCode: {
      valid: staticIssues.every((i) => i.severity !== 'error'),
      issues: staticIssues,
      specSourceInSync: specHashMatch,
    },
    compiler: {
      connected: false,
      status: 'not_executed',
      message:
        'Actual MetaEditor 5 compiler is not connected in this web environment. Compilation was NOT executed; static MQL5 validation above is not a substitute for MetaEditor compilation.',
    },
    runtimeSimulation: {
      status: 'deferred_to_quant_lab',
      message:
        'Strategy simulation, backtesting, Monte Carlo, and walk-forward execution are deferred to MEVO Quant Lab via the Quant Lab export package.',
    },
  };
}
