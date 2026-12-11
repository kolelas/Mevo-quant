import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { buildDefaultExampleStrategySpec } from '../src/strategyLab/defaults';
import { computeSpecHash, validateSpecAgainstSchema } from '../src/strategyLab/schema';
import { AiProposal, StrategySpecification } from '../src/strategyLab/types';

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceError(
      503,
      'AI_KEY_MISSING',
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Secrets to run AI generation, or continue using Visual Studio and Manual MQL5 modes.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function summarizeSpecDiff(prev: StrategySpecification, next: StrategySpecification): string[] {
  const diffs: string[] = [];
  if (prev.name !== next.name) diffs.push(`Project renamed: "${prev.name}" -> "${next.name}"`);
  if (prev.primaryTimeframe !== next.primaryTimeframe) {
    diffs.push(`Primary timeframe changed: ${prev.primaryTimeframe} -> ${next.primaryTimeframe}`);
  }
  if (prev.direction !== next.direction) {
    diffs.push(`Trading direction changed: ${prev.direction} -> ${next.direction}`);
  }
  if (prev.indicators.length !== next.indicators.length) {
    diffs.push(`Indicators updated: ${prev.indicators.length} -> ${next.indicators.length} definitions`);
  }
  if (JSON.stringify(prev.buyEntryRules) !== JSON.stringify(next.buyEntryRules)) {
    diffs.push('Buy entry rule tree modified');
  }
  if (JSON.stringify(prev.sellEntryRules) !== JSON.stringify(next.sellEntryRules)) {
    diffs.push('Sell entry rule tree modified');
  }
  if (JSON.stringify(prev.eaConfig.positionManagement) !== JSON.stringify(next.eaConfig.positionManagement)) {
    diffs.push(
      `Position management updated (SL: ${next.eaConfig.positionManagement.stopLossMode}=${next.eaConfig.positionManagement.stopLossValue}, TP: ${next.eaConfig.positionManagement.takeProfitMode}=${next.eaConfig.positionManagement.takeProfitValue})`
    );
  }
  if (JSON.stringify(prev.eaConfig.riskManagement) !== JSON.stringify(next.eaConfig.riskManagement)) {
    diffs.push(`Risk management updated (${next.eaConfig.riskManagement.sizingMode})`);
  }
  if (diffs.length === 0) diffs.push('Updated specification metadata / parameters');
  return diffs;
}

const aiPatchSchema = {
  type: Type.OBJECT,
  properties: {
    needsClarification: {
      type: Type.BOOLEAN,
      description: 'True only when user prompt omits essential strategy direction, indicators, or timeframe.',
    },
    clarificationQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    summary: { type: Type.STRING },
    explanation: { type: Type.STRING },
    updatedSpecificationJson: {
      type: Type.STRING,
      description:
        'Complete valid JSON string matching StrategySpecification schema when needsClarification is false.',
    },
  },
  required: ['needsClarification', 'clarificationQuestions', 'summary', 'explanation', 'updatedSpecificationJson'],
};

export async function generateAiStrategyProposal(params: {
  mode: 'build-with-ai' | 'build-together';
  prompt: string;
  currentSpec: StrategySpecification;
}): Promise<AiProposal> {
  const cleanPrompt = params.prompt.trim();
  if (cleanPrompt.length < 4) {
    throw new AiServiceError(400, 'INVALID_PROMPT', 'Please provide a clear strategy or engineering instruction.');
  }

  const ai = getAiClient();
  const baselineSpec =
    params.mode === 'build-with-ai'
      ? buildDefaultExampleStrategySpec(params.currentSpec.id, params.currentSpec.name)
      : params.currentSpec;

  const systemInstruction = `You are the senior MetaTrader 5 / MQL5 Quantitative Strategy Engineer inside MEVO Strategy Lab.
You MUST output a valid JSON object matching the response schema.
Rules:
1. If mode is "build-with-ai" and the prompt is extremely vague (e.g. "make money" with zero indicators, price action, or timeframe intent), set needsClarification=true and ask 2-3 targeted clarifying questions.
2. Otherwise set needsClarification=false and construct "updatedSpecificationJson" as a JSON-stringified StrategySpecification preserving schemaVersion "${baselineSpec.schemaVersion}", id "${params.currentSpec.id}", targetPlatform "MetaTrader 5", languageTarget "MQL5", and all required fields from the baseline spec.
3. Never invent fake backtest numbers or profitability guarantees.
4. Keep indicator IDs unique and ensure every indicator referenced in buyEntryRules/sellEntryRules/confirmationRules/exitRules exists in "indicators".`;

  const userContent = `Mode: ${params.mode}
User Request: ${cleanPrompt}

Current Specification JSON (use as structural template and preserve untouched sections):
${JSON.stringify(baselineSpec)}`;

  let parsed: {
    needsClarification: boolean;
    clarificationQuestions: string[];
    summary: string;
    explanation: string;
    updatedSpecificationJson: string;
  };

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: userContent,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: aiPatchSchema,
        temperature: 0.2,
      },
    });
    const text = response.text?.trim();
    if (!text) {
      throw new Error('Empty response received from Gemini API.');
    }
    parsed = JSON.parse(text);
  } catch (err) {
    if (err instanceof AiServiceError) throw err;
    throw new AiServiceError(
      502,
      'AI_UPSTREAM_ERROR',
      err instanceof Error ? `Gemini API call failed: ${err.message}` : 'Gemini API call failed.'
    );
  }

  const now = new Date().toISOString();
  const proposalId = `prop-${crypto.randomUUID().slice(0, 8)}`;

  if (parsed.needsClarification) {
    return {
      id: proposalId,
      mode: params.mode,
      prompt: cleanPrompt,
      status: 'clarification-needed',
      summary: parsed.summary || 'Clarification requested before modifying specification',
      explanation: parsed.explanation || 'Please answer the questions below so the specification can be drafted accurately.',
      clarificationQuestions:
        parsed.clarificationQuestions?.length > 0
          ? parsed.clarificationQuestions
          : ['Which primary timeframe (e.g., M15, H1, H4) should this strategy run on?'],
      diffSummary: [],
      createdAt: now,
      model: GEMINI_MODEL,
    };
  }

  let candidateSpec: StrategySpecification;
  try {
    candidateSpec = JSON.parse(parsed.updatedSpecificationJson) as StrategySpecification;
  } catch {
    throw new AiServiceError(502, 'AI_MALFORMED_SPEC', 'AI model returned non-JSON specification output.');
  }

  // Enforce invariants & schema validation before surfacing proposal to user
  candidateSpec.id = params.currentSpec.id;
  candidateSpec.targetPlatform = 'MetaTrader 5';
  candidateSpec.languageTarget = 'MQL5';
  candidateSpec.sourceAssociations = {
    entryFilePath: 'src/Main.mq5',
    lastSyncedSpecHash: computeSpecHash(candidateSpec),
  };

  const schemaCheck = validateSpecAgainstSchema(candidateSpec);
  if (!schemaCheck.valid) {
    throw new AiServiceError(
      422,
      'AI_SPEC_SCHEMA_REJECTED',
      `AI-generated specification did not pass schema validation: ${schemaCheck.errors[0]?.path} ${schemaCheck.errors[0]?.message}`
    );
  }

  return {
    id: proposalId,
    mode: params.mode,
    prompt: cleanPrompt,
    status: 'pending',
    summary: parsed.summary || 'AI Specification Proposal',
    explanation: parsed.explanation || 'Review the proposed changes before accepting.',
    proposedSpec: candidateSpec,
    diffSummary: summarizeSpecDiff(params.currentSpec, candidateSpec),
    createdAt: now,
    model: GEMINI_MODEL,
  };
}
