import { NextResponse } from 'next/server';
import { ApiError, handle, readJson } from '@/lib/api';
import { createClient } from '@/lib/supabase/server';
import { firstIssue, loginSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      throw new ApiError(401, 'Email or password is not correct.');
    }

    return NextResponse.json({ ok: true });
  });
}
