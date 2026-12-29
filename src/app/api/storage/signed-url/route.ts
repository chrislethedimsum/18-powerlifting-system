import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    if (!claimsData?.claims?.sub) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { paths } = (await req.json()) as { paths?: string[] };
    if (!Array.isArray(paths) || paths.length === 0) {
      return NextResponse.json({ urls: {} });
    }

    // RLS on storage.objects enforces owner or coach access automatically with user JWT
    const urls: Record<string, string> = {};
    for (const p of paths.slice(0, 12)) {
      if (!p) continue;
      const { data } = await supabase.storage
        .from('progress-photos')
        .createSignedUrl(p, 3600);
      if (data?.signedUrl) {
        urls[p] = data.signedUrl;
      }
    }

    return NextResponse.json({ urls });
  } catch (err) {
    console.error('signed-url error:', err);
    return NextResponse.json({ error: 'Failed to sign URLs' }, { status: 500 });
  }
}
