import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { firstIssue, normalizeOptional, profileSchema } from '@/lib/validation';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export async function PATCH(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const { data: taken } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', data.username)
      .neq('id', user.id)
      .maybeSingle();
    if (taken) throw new ApiError(409, 'That username is already taken. Pick another one.');

    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        username: data.username,
        display_name: data.display_name,
        headline: normalizeOptional(data.headline),
        bio: normalizeOptional(data.bio),
        location: normalizeOptional(data.location),
        website: normalizeOptional(data.website),
      })
      .eq('id', user.id)
      .select('*')
      .single();

    if (error || !updated) {
      if (error?.code === '23505') throw new ApiError(409, 'That username is already taken. Pick another one.');
      throw new ApiError(400, 'Could not save your profile. Try again.');
    }

    return NextResponse.json({ ok: true, profile: updated });
  });
}

// Upload a new avatar to Supabase Storage (bucket "avatars").
export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, 'Expected a file upload.');
    }

    const file = form.get('avatar');
    if (!(file instanceof File) || file.size === 0) {
      throw new ApiError(400, 'Choose an image file first.');
    }
    if (!AVATAR_TYPES[file.type]) {
      throw new ApiError(415, 'Use a PNG, JPG or WebP image.');
    }
    if (file.size > MAX_AVATAR_BYTES) {
      throw new ApiError(413, 'The image is too large. Use an image under 2 MB.');
    }

    const ext = AVATAR_TYPES[file.type];
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      console.error('[profile] Avatar upload failed:', uploadError.message);
      throw new ApiError(500, 'Could not upload the image. Check that the SQL migration created the "avatars" bucket.');
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('id', user.id);
    if (updateError) throw new ApiError(500, 'Could not save the new avatar.');

    return NextResponse.json({ ok: true, avatarUrl: publicUrl });
  });
}

// Remove the avatar.
export async function DELETE() {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const { data: profile } = await supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', user.id);
    if (error) throw new ApiError(500, 'Could not remove the avatar.');

    const current = (profile as { avatar_url: string | null } | null)?.avatar_url;
    const marker = '/storage/v1/object/public/avatars/';
    if (current && current.includes(marker)) {
      const path = decodeURIComponent(current.split(marker)[1] ?? '');
      if (path.startsWith(`${user.id}/`)) {
        await supabase.storage.from('avatars').remove([path]);
      }
    }

    return NextResponse.json({ ok: true });
  });
}
