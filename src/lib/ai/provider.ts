// Provider abstraction for AI features. The rest of the app only depends on
// this interface, so another provider can be swapped in without touching routes.

export const AI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'] as const;
export type AiModel = (typeof AI_MODELS)[number];
export const DEFAULT_AI_MODEL: AiModel = 'gemini-2.5-flash';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiGenerateOptions {
  system?: string;
  model?: AiModel | string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AiUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AiResult {
  text: string;
  model: string;
  usage?: AiUsage;
}

export interface AiProvider {
  readonly name: string;
  generate(messages: AiMessage[], options?: AiGenerateOptions): Promise<AiResult>;
}

export class AiNotConfiguredError extends Error {
  constructor(
    message = 'AI features are not configured. Add GEMINI_API_KEY to .env.local and restart the app.',
  ) {
    super(message);
    this.name = 'AiNotConfiguredError';
  }
}

export class AiProviderError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'AiProviderError';
    this.status = status;
    this.code = code;
  }
}

export const DEFAULT_ASSISTANT_PROMPT = `You are NEXORA Assistant, the built-in AI helper of LAMC NEXORA.
LAMC NEXORA is one platform with six modules: NEXORA (creator social), AIVERSE (AI tools), BUILDVERSE (developer projects), MINDS (ideas and discussions), SHOWCASE (portfolios) and ORBIT (teams and tasks).
Give clear, practical, correct answers. Use short paragraphs or lists. Say plainly when you are not sure. Do not invent facts about the user or their data.`;

export function isAiModel(value: unknown): value is AiModel {
  return typeof value === 'string' && (AI_MODELS as readonly string[]).includes(value);
}

export function clampTemperature(value: number | undefined): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0.7;
  return Math.min(2, Math.max(0, value));
}
