import { describe, expect, it, vi } from 'vitest';
import { GeminiProvider, buildGeminiRequest, parseGeminiResponse } from '@/lib/ai/gemini';
import { AiProviderError } from '@/lib/ai/provider';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('parseGeminiResponse', () => {
  it('joins text parts and maps usage', () => {
    const result = parseGeminiResponse(
      {
        candidates: [{ content: { parts: [{ text: 'Hello ' }, { text: 'world' }] } }],
        usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2, totalTokenCount: 7 },
      },
      'gemini-2.5-flash',
    );
    expect(result.text).toBe('Hello world');
    expect(result.model).toBe('gemini-2.5-flash');
    expect(result.usage?.totalTokens).toBe(7);
  });

  it('gives a clear message when the response is blocked', () => {
    expect(() => parseGeminiResponse({ promptFeedback: { blockReason: 'SAFETY' } }, 'gemini-2.5-flash')).toThrowError(
      /safety filters/,
    );
  });

  it('throws AiProviderError when there is no text', () => {
    expect(() => parseGeminiResponse({}, 'gemini-2.5-flash')).toThrowError(AiProviderError);
  });
});

describe('buildGeminiRequest', () => {
  it('maps roles, adds the system instruction and clamps the temperature', () => {
    const { model, body } = buildGeminiRequest(
      [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello' },
      ],
      { system: 'Be brief', model: 'gemini-2.5-pro', temperature: 9 },
    );
    expect(model).toBe('gemini-2.5-pro');
    expect(body.systemInstruction).toEqual({ parts: [{ text: 'Be brief' }] });
    const contents = body.contents as { role: string; parts: { text: string }[] }[];
    expect(contents.map((c) => c.role)).toEqual(['user', 'model']);
    expect((body.generationConfig as { temperature: number }).temperature).toBe(2);
  });

  it('uses the default model and skips a blank system prompt', () => {
    const { model, body } = buildGeminiRequest([{ role: 'user', content: 'Hi' }], { system: '   ' });
    expect(model).toBe('gemini-2.5-flash');
    expect(body.systemInstruction).toBeUndefined();
  });

  it('drops empty messages', () => {
    const { body } = buildGeminiRequest([
      { role: 'user', content: '  ' },
      { role: 'user', content: 'Real message' },
    ]);
    expect((body.contents as unknown[]).length).toBe(1);
  });
});

describe('GeminiProvider', () => {
  it('sends the key in a header and never in the URL', async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockResolvedValueOnce(jsonResponse({ candidates: [{ content: { parts: [{ text: 'Hi there' }] } }] }));

    const provider = new GeminiProvider('test-key', fetcher);
    const result = await provider.generate([{ role: 'user', content: 'Hello' }]);

    expect(result.text).toBe('Hi there');
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).toContain('/models/gemini-2.5-flash:generateContent');
    expect(String(url)).not.toContain('test-key');
    expect(String(url)).not.toContain('key=');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
  });

  it('maps 429 responses to a clear rate limit error', async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockResolvedValueOnce(jsonResponse({ error: { message: 'Quota exceeded', status: 'RESOURCE_EXHAUSTED' } }, 429));
    const provider = new GeminiProvider('test-key', fetcher);
    await expect(provider.generate([{ role: 'user', content: 'Hi' }])).rejects.toMatchObject({
      status: 429,
      message: expect.stringMatching(/rate limited/),
    });
  });

  it('maps rejected keys to the provider status', async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockResolvedValueOnce(jsonResponse({ error: { message: 'API key not valid' } }, 400));
    const provider = new GeminiProvider('bad-key', fetcher);
    await expect(provider.generate([{ role: 'user', content: 'Hi' }])).rejects.toMatchObject({ status: 400 });
  });

  it('maps network failures to a retryable error', async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockRejectedValueOnce(new TypeError('fetch failed'));
    const provider = new GeminiProvider('test-key', fetcher);
    await expect(provider.generate([{ role: 'user', content: 'Hi' }])).rejects.toMatchObject({ status: 504 });
  });

  it('refuses to call the provider without a key or messages', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const provider = new GeminiProvider('', fetcher);
    await expect(provider.generate([{ role: 'user', content: 'Hi' }])).rejects.toMatchObject({ status: 503 });

    const ok = new GeminiProvider('test-key', fetcher);
    await expect(ok.generate([])).rejects.toMatchObject({ status: 400 });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
