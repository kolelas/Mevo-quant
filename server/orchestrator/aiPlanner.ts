import { GoogleGenAI, Type } from '@google/genai';
import type { MevoProjectRecord, ProjectPlanCategory, ProjectPlanDraft, TerminalId } from '../../src/orchestrator/types';

const GEMINI_MODEL = 'gemini-4-hydrogen';
const TERMINALS: readonly TerminalId[] = ['charts', 'strategy-lab', 'quant-lab'];
const CATEGORIES: readonly ProjectPlanCategory[] = [
  'requirements', 'design', 'historical-research', 'simulation-validation', 'quality-review',
];

export class ProjectPlannerError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = 'ProjectPlannerError';
  }
}

export interface ProjectPlanRequest { prompt: string; context?: string; }
export type ProjectPlanGenerator = (project: MevoProjectRecord, request: ProjectPlanRequest) => Promise<ProjectPlanDraft>;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new ProjectPlannerError(503, 'AI_KEY_MISSING', 'GEMINI_API_KEY is not configured on the server.');
  return new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'mevo-quant-orchestrator' } } });
}

function isStringArray(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return Array.isArray(value) && value.length <= maxItems
    && value.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= maxLength);
}

function validateDraft(value: unknown): ProjectPlanDraft {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ProjectPlannerError(502, 'AI_PLAN_INVALID', 'Gemini returned a plan with an invalid structure.');
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.summary !== 'string' || raw.summary.trim().length < 12 || raw.summary.length > 1800
    || !isStringArray(raw.assumptions, 12, 500)
    || !isStringArray(raw.risks, 12, 500)
    || !isStringArray(raw.openQuestions, 10, 500)
    || !Array.isArray(raw.milestones) || raw.milestones.length < 1 || raw.milestones.length > 8) {
    throw new ProjectPlannerError(502, 'AI_PLAN_INVALID', 'Gemini returned a plan that failed structural validation.');
  }
  const milestones = raw.milestones.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new ProjectPlannerError(502, 'AI_PLAN_INVALID', `Milestone ${index + 1} is invalid.`);
    }
    const milestone = item as Record<string, unknown>;
    if (typeof milestone.title !== 'string' || !milestone.title.trim() || milestone.title.length > 120
      || typeof milestone.description !== 'string' || !milestone.description.trim() || milestone.description.length > 700
      || typeof milestone.category !== 'string' || !CATEGORIES.includes(milestone.category as ProjectPlanCategory)
      || typeof milestone.terminal !== 'string' || !TERMINALS.includes(milestone.terminal as TerminalId)
      || !isStringArray(milestone.deliverables, 6, 300)
      || !isStringArray(milestone.acceptanceCriteria, 6, 300)) {
      throw new ProjectPlannerError(502, 'AI_PLAN_INVALID', `Milestone ${index + 1} failed validation.`);
    }
    return {
      id: `milestone-${index + 1}`, title: milestone.title.trim(), description: milestone.description.trim(),
      category: milestone.category as ProjectPlanCategory, terminal: milestone.terminal as TerminalId,
      deliverables: milestone.deliverables, acceptanceCriteria: milestone.acceptanceCriteria,
    };
  });
  return {
    summary: raw.summary.trim(), assumptions: raw.assumptions, milestones,
    risks: raw.risks, openQuestions: raw.openQuestions, model: GEMINI_MODEL,
  };
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
    risks: { type: Type.ARRAY, items: { type: Type.STRING } },
    openQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    milestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING }, description: { type: Type.STRING },
          category: { type: Type.STRING, enum: [...CATEGORIES] },
          terminal: { type: Type.STRING, enum: [...TERMINALS] },
          deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
          acceptanceCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'description', 'category', 'terminal', 'deliverables', 'acceptanceCriteria'],
      },
    },
  },
  required: ['summary', 'assumptions', 'risks', 'openQuestions', 'milestones'],
};

export const generateProjectPlan: ProjectPlanGenerator = async (project, request) => {
  const prompt = request.prompt.trim();
  if (prompt.length < 8 || prompt.length > 6000) {
    throw new ProjectPlannerError(400, 'INVALID_PLAN_PROMPT', 'Describe the project goal in 8–6000 characters.');
  }
  const context = (request.context || '').trim();
  if (context.length > 8000) {
    throw new ProjectPlannerError(400, 'INVALID_PLAN_CONTEXT', 'Project context must be 8000 characters or fewer.');
  }
  let responseText = '';
  try {
    const response = await getClient().models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        `Project name: ${project.name}`, `Project type: ${project.projectType}`,
        `Project description: ${project.description}`, `Starting terminal: ${project.startTerminal}`,
        `User goal: ${prompt}`, context ? `Additional project context: ${context}` : '',
      ].filter(Boolean).join('\n\n'),
      config: {
        systemInstruction: `You are the central MEVO project planning intelligence. Produce a concrete, ordered, testable project plan as JSON matching the schema. The platform coordinates Charts, Strategy Lab and Quant Lab. Respect the project's actual goal and do not invent existing capabilities, test results, data availability or completed work. Use only these milestone categories: requirements, design, historical-research, simulation-validation, quality-review. Assign each milestone to the most relevant terminal. Keep work scoped to software design, source review, data quality, historical research and offline simulation. Never propose live brokerage connections, live orders, copy trading, real-money execution, deployment to a live account, or automated financial decisions. Do not promise profitability. Every milestone needs concrete deliverables and acceptance criteria. Surface missing information as open questions instead of guessing. Keep the plan concise and technically actionable.`,
        responseMimeType: 'application/json', responseSchema, temperature: 0.2,
      },
    });
    responseText = response.text?.trim() || '';
  } catch (error) {
    if (error instanceof ProjectPlannerError) throw error;
    throw new ProjectPlannerError(502, 'AI_UPSTREAM_ERROR',
      error instanceof Error ? `Gemini planning request failed: ${error.message}` : 'Gemini planning request failed.');
  }
  if (!responseText) throw new ProjectPlannerError(502, 'AI_EMPTY_RESPONSE', 'Gemini returned an empty project plan.');
  let parsed: unknown;
  try { parsed = JSON.parse(responseText); }
  catch { throw new ProjectPlannerError(502, 'AI_PLAN_INVALID', 'Gemini returned malformed JSON.'); }
  return validateDraft(parsed);
};
