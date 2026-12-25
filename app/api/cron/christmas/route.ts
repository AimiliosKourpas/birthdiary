import { adminSupabase } from '@/utils/supabase/adminClient';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { sendChristmas } from '@/lib/email/seasonal';

const resend = new Resend(process.env.RESEND_API_KEY!);

// About a second per email (Resend allows 2 a second).
export const maxDuration = 300;
export const dynamic = 'force-dynamic';

/** Runs on 25 December (vercel.json). Sends each person the greeting once a year. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // A run on any other day (a manual call, a misconfigured schedule) sends nothing.
  const now = new Date();
  if (now.getUTCMonth() !== 11 || now.getUTCDate() !== 25) {
    return NextResponse.json({ skipped: 'not Christmas Day' });
  }

  try {
    const result = await sendChristmas({
      db: adminSupabase,
      resend,
      secret,
      year: now.getUTCFullYear(),
    });
    const totals = result.totals!;
    const ok = totals.failed === 0 && totals.notReached === 0;
    console.log('Christmas greeting:', { eligible: result.eligible, ...totals });
    return NextResponse.json({ success: ok, eligible: result.eligible, ...totals }, { status: ok ? 200 : 500 });
  } catch (error) {
    console.error('Christmas greeting stopped:', error);
    return NextResponse.json({ error: 'Christmas greeting stopped' }, { status: 500 });
  }
}
