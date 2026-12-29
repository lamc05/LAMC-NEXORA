import { getGeminiApiKey } from '@/lib/env';
import { GeminiProvider } from './gemini';
import { AiNotConfiguredError, type AiProvider } from './provider';

/**
 * Server-only factory for the configured AI provider.
 * Throws AiNotConfiguredError when GEMINI_API_KEY is missing.
 */
export function getAiProvider(): AiProvider {
  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new AiNotConfiguredError();
  return new GeminiProvider(apiKey);
}

export * from './provider';
