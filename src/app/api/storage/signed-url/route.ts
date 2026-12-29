import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

// Eight even weeks in a full cycle, with three photos per week.
const BodySchema = z.object({ paths: z.array(z.string().min(1).max(1024)).max(24) });

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    if (!claimsData?.claims?.sub) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid photo paths' }, { status: 400 });
    }
    const paths = [...new Set(parsed.data.paths)];
    if (paths.length === 0) {
      return NextResponse.json({ urls: {} });
    }

    // RLS on storage.objects enforces owner or coach access automatically with user JWT
    const { data, error } = await supabase.storage
      .from('progress-photos')
      .createSignedUrls(paths, 3600);
    if (error) throw error;
    const urls = Object.fromEntries((data ?? []).flatMap((item) =>
      item.path && item.signedUrl && !item.error ? [[item.path, item.signedUrl]] : []
    ));

    return NextResponse.json({ urls });
  } catch (err) {
    console.error('signed-url error:', err);
    return NextResponse.json({ error: 'Failed to sign URLs' }, { status: 500 });
  }
}
