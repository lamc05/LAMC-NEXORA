import { describe, expect, it } from 'vitest';
import {
  agentCreateSchema,
  chatSchema,
  firstIssue,
  postSchema,
  signupSchema,
  taskCreateSchema,
  taskUpdateSchema,
} from '@/lib/validation';

describe('signupSchema', () => {
  it('accepts valid input and normalises email and username', () => {
    const result = signupSchema.safeParse({
      email: '  Ada@Example.COM ',
      password: 'supersecret',
      username: ' Ada_Lovelace ',
      displayName: 'Ada Lovelace',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('ada@example.com');
      expect(result.data.username).toBe('ada_lovelace');
    }
  });

  it('rejects a short password and a bad username', () => {
    const short = signupSchema.safeParse({
      email: 'ada@example.com',
      password: 'short',
      username: 'ada',
      displayName: 'Ada',
    });
    expect(short.success).toBe(false);

    const badName = signupSchema.safeParse({
      email: 'ada@example.com',
      password: 'supersecret',
      username: 'Ada Lovelace!',
      displayName: 'Ada',
    });
    expect(badName.success).toBe(false);
    if (!badName.success) expect(firstIssue(badName.error)).toMatch(/Username/);
  });
});

describe('postSchema', () => {
  it('trims the body and rejects empty posts', () => {
    const ok = postSchema.safeParse({ body: '  Hello NEXORA  ', tags: 'ai', communityId: null });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.body).toBe('Hello NEXORA');

    expect(postSchema.safeParse({ body: '   ' }).success).toBe(false);
    expect(postSchema.safeParse({ body: 'x'.repeat(4001) }).success).toBe(false);
  });
});

describe('task schemas', () => {
  it('applies defaults when creating a task', () => {
    const result = taskCreateSchema.safeParse({ title: 'Ship the board' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('todo');
      expect(result.data.priority).toBe('medium');
    }
  });

  it('does not inject defaults on partial updates', () => {
    const result = taskUpdateSchema.safeParse({ status: 'done' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('done');
      expect(result.data.priority).toBeUndefined();
      expect(result.data.title).toBeUndefined();
    }
  });

  it('rejects invalid status and due dates', () => {
    expect(taskUpdateSchema.safeParse({ status: 'blocked' }).success).toBe(false);
    expect(taskUpdateSchema.safeParse({ dueDate: '29-12-2026' }).success).toBe(false);
    expect(taskUpdateSchema.safeParse({ dueDate: '2026-12-29' }).success).toBe(true);
  });
});

describe('agentCreateSchema', () => {
  it('coerces the temperature and uses the default model', () => {
    const result = agentCreateSchema.safeParse({
      name: 'Reviewer',
      systemPrompt: 'Review code carefully and point out bugs.',
      temperature: '0.4',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.temperature).toBe(0.4);
      expect(result.data.model).toBe('gemini-2.5-flash');
      expect(result.data.isPublic).toBe(true);
    }
  });

  it('rejects out-of-range temperatures and unknown models', () => {
    const hot = agentCreateSchema.safeParse({
      name: 'Reviewer',
      systemPrompt: 'Review code carefully and point out bugs.',
      temperature: 3,
    });
    expect(hot.success).toBe(false);

    const badModel = agentCreateSchema.safeParse({
      name: 'Reviewer',
      systemPrompt: 'Review code carefully and point out bugs.',
      model: 'not-a-model',
    });
    expect(badModel.success).toBe(false);
  });
});

describe('chatSchema', () => {
  it('accepts a message with no conversation yet and rejects empty text', () => {
    expect(chatSchema.safeParse({ message: 'Hello', conversationId: null, agentId: null }).success).toBe(true);
    expect(chatSchema.safeParse({ message: '   ' }).success).toBe(false);
  });
});
