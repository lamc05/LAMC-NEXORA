// Central environment access. Values are read at request time with bracket
// access so a production build never bakes a missing value into the bundle.
// Server-only secrets (service role key, Gemini key) must never be imported
// from a client component.

export class MissingSupabaseConfigError extends Error {
  constructor() {
    super(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart the app.',
    );
    this.name = 'MissingSupabaseConfigError';
  }
}

function readEnv(name: string): string {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

export function getSupabaseUrl(): string {
  return readEnv('NEXT_PUBLIC_SUPABASE_URL');
}

export function getSupabaseAnonKey(): string {
  return readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) throw new MissingSupabaseConfigError();
  return { url, anonKey };
}

export function getServiceRoleKey(): string | null {
  return readEnv('SUPABASE_SERVICE_ROLE_KEY') || null;
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(getServiceRoleKey());
}

export function getGeminiApiKey(): string | null {
  return readEnv('GEMINI_API_KEY') || null;
}

export function isAiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

export function getSiteUrl(): string | null {
  const raw = readEnv('NEXT_PUBLIC_SITE_URL');
  if (!raw) return null;
  return raw.replace(/\/+$/, '');
}

export interface EnvReportItem {
  name: string;
  required: boolean;
  secret: boolean;
  present: boolean;
  description: string;
}

export function getEnvReport(): EnvReportItem[] {
  return [
    {
      name: 'NEXT_PUBLIC_SUPABASE_URL',
      required: true,
      secret: false,
      present: Boolean(getSupabaseUrl()),
      description: 'Supabase project URL (Project Settings -> API).',
    },
    {
      name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      required: true,
      secret: false,
      present: Boolean(getSupabaseAnonKey()),
      description: 'Supabase anon (publishable) key. Safe for the browser, used server-side here.',
    },
    {
      name: 'SUPABASE_SERVICE_ROLE_KEY',
      required: true,
      secret: true,
      present: Boolean(getServiceRoleKey()),
      description: 'Server-only key. Used to create notifications for other users.',
    },
    {
      name: 'GEMINI_API_KEY',
      required: false,
      secret: true,
      present: Boolean(getGeminiApiKey()),
      description: 'Server-only key. Required for AIVERSE chat and agents.',
    },
  ];
}
