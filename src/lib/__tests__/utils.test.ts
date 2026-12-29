import { describe, expect, it } from 'vitest';
import {
  initials,
  parseTags,
  safeExternalUrl,
  sanitizeSearchTerm,
  slugify,
  truncate,
  uniqueSlug,
} from '@/lib/utils';

describe('slugify', () => {
  it('builds URL-safe slugs', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
    expect(slugify('  Café Crème 2026 ')).toBe('cafe-creme-2026');
    expect(slugify('---')).toBe('');
  });

  it('appends a random suffix with uniqueSlug', () => {
    const slug = uniqueSlug('My Project');
    expect(slug).toMatch(/^my-project-[a-z0-9]{4}$/);
  });
});

describe('parseTags', () => {
  it('normalises, removes duplicates and caps the count', () => {
    expect(parseTags('Next.js, #Supabase  supabase AI')).toEqual(['nextjs', 'supabase', 'ai']);
    expect(parseTags('a one two three four five six')).toEqual(['one', 'two', 'three', 'four', 'five']);
    expect(parseTags('')).toEqual([]);
    expect(parseTags(null)).toEqual([]);
  });
});

describe('initials', () => {
  it('uses the first letters of the first two words', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('nexora')).toBe('NE');
    expect(initials('   ')).toBe('N');
  });
});

describe('safeExternalUrl', () => {
  it('only allows http and https links', () => {
    expect(safeExternalUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,hi')).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});

describe('sanitizeSearchTerm', () => {
  it('removes PostgREST syntax characters', () => {
    expect(sanitizeSearchTerm('  next,js (test)%_  ')).toBe('next js test');
  });
});

describe('truncate', () => {
  it('shortens long text and keeps short text', () => {
    expect(truncate('hello', 10)).toBe('hello');
    expect(truncate('hello world', 8)).toBe('hello w…');
  });
});
