import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { firstIssue, notificationUpdateSchema } from '@/lib/validation';

export async function PATCH(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = notificationUpdateSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    if (parsed.data.action === 'mark_all_read') {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .is('read_at', null);
      if (error) throw new ApiError(400, 'Could not update notifications.');
      return NextResponse.json({ ok: true });
    }

    if (!parsed.data.id) throw new ApiError(400, 'Notification id is required.');
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', parsed.data.id)
      .eq('user_id', user.id);
    if (error) throw new ApiError(400, 'Could not update the notification.');
    return NextResponse.json({ ok: true });
  });
}
