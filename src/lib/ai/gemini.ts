import {
  AiProviderError,
  DEFAULT_AI_MODEL,
  clampTemperature,
  type AiGenerateOptions,
  type AiMessage,
  type AiProvider,
  type AiResult,
} from './provider';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const REQUEST_TIMEOUT_MS = 60_000;

export interface GeminiPayload {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: { message?: string; status?: string; code?: number };
}

/** Convert a Gemini API payload into our provider result. Exported for tests. */
export function parseGeminiResponse(payload: GeminiPayload, model: string): AiResult {
  const text = (payload.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    const reason = payload.promptFeedback?.blockReason ?? payload.candidates?.[0]?.finishReason;
    const blocked = reason === 'SAFETY' || reason === 'PROHIBITED_CONTENT' || reason === 'BLOCKLIST' || reason === 'RECITATION';
    throw new AiProviderError(
      blocked
        ? 'The AI response was blocked by safety filters. Try a different prompt.'
        : 'The AI returned an empty response. Try again.',
      502,
      reason,
    );
  }

  const meta = payload.usageMetadata;
  return {
    text,
    model,
    usage: meta
      ? {
          promptTokens: meta.promptTokenCount,
          completionTokens: meta.candidatesTokenCount,
          totalTokens: meta.totalTokenCount,
        }
      : undefined,
  };
}

export function buildGeminiRequest(messages: AiMessage[], options: AiGenerateOptions = {}) {
  const model = options.model && options.model.trim() ? options.model.trim() : DEFAULT_AI_MODEL;
  const contents = messages
    .filter((m) => m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: clampTemperature(options.temperature),
      maxOutputTokens: options.maxOutputTokens ?? 2048,
    },
  };

  const system = options.system?.trim();
  if (system) {
    body.systemInstruction = { parts: [{ text: system }] };
  }

  return { model, body };
}

export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  private readonly apiKey: string;
  private readonly fetcher: typeof fetch;

  constructor(apiKey: string, fetcher: typeof fetch = fetch) {
    this.apiKey = apiKey;
    this.fetcher = fetcher;
  }

  async generate(messages: AiMessage[], options: AiGenerateOptions = {}): Promise<AiResult> {
    if (!this.apiKey) {
      throw new AiProviderError('The Gemini API key is missing.', 503);
    }
    if (messages.length === 0) {
      throw new AiProviderError('No messages to send.', 400);
    }

    const { model, body } = buildGeminiRequest(messages, options);
    const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;

    let response: Response;
    try {
      response = await this.fetcher(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw new AiProviderError(
        timedOut
          ? 'The AI provider took too long to answer. Try again.'
          : 'Could not reach the AI provider. Check the server connection and try again.',
        504,
      );
    }

    let payload: GeminiPayload = {};
    try {
      payload = (await response.json()) as GeminiPayload;
    } catch {
      payload = {};
    }

    if (!response.ok) {
      const detail = payload.error?.message;
      if (response.status === 429) {
        throw new AiProviderError('The AI provider is rate limited. Wait a moment and try again.', 429, payload.error?.status);
      }
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        throw new AiProviderError(
          detail ? `The AI request was rejected: ${detail}` : 'The AI request was rejected. Check that GEMINI_API_KEY is valid.',
          response.status,
          payload.error?.status,
        );
      }
      throw new AiProviderError(
        'The AI provider is unavailable right now. Try again.',
        response.status >= 500 ? 502 : response.status,
        payload.error?.status,
      );
    }

    return parseGeminiResponse(payload, model);
  }
}
