import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isSupabaseConfigured } from '@/lib/env';

const AUTH_PAGES = new Set(['/login', '/signup']);

function copyCookies(from: NextResponse, to: NextResponse): NextResponse {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  return to;
}

/**
 * Refresh the Supabase session on every request and guard private routes.
 * When Supabase env vars are missing the request passes through so pages can
 * show a clear setup message instead of crashing.
 */
export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  const { url, anonKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  let user = null;
  try {
    const result = await supabase.auth.getUser();
    user = result.data.user;
  } catch {
    // Network failure while checking the session: let the request continue.
    return response;
  }

  const { pathname, search } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.has(pathname);
  const isPublic =
    pathname === '/' ||
    isAuthPage ||
    pathname === '/auth/callback' ||
    pathname.startsWith('/api/auth/') ||
    pathname === '/api/health';
  const isApi = pathname.startsWith('/api/');

  if (!user && !isPublic) {
    if (isApi) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
    }
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.search = '';
    redirectUrl.searchParams.set('next', `${pathname}${search}`);
    return copyCookies(response, NextResponse.redirect(redirectUrl));
  }

  if (user && isAuthPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    redirectUrl.search = '';
    return copyCookies(response, NextResponse.redirect(redirectUrl));
  }

  return response;
}
