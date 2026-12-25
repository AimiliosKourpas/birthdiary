/**
 * Sends this year's Christmas greeting by hand (the cron job does it on
 * 25 December). Shares the once-a-year record with the cron job, so running
 * both never sends anyone two.
 *
 *   npm run christmas            dry run: counts only
 *   npm run christmas -- --send  really send
 *
 * Prints counts, never names or addresses.
 */
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { sendChristmas } from '../lib/email/seasonal';

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env.local`);
  return value;
}

const db = createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
});

sendChristmas({
  db,
  resend: new Resend(env('RESEND_API_KEY')),
  secret: env('CRON_SECRET'),
  year: new Date().getUTCFullYear(),
  dryRun: !process.argv.includes('--send'),
})
  .then(({ campaign, eligible, excluded, totals }) => {
    console.log(`${campaign}: eligible ${eligible}`, 'left out:', excluded);
    console.log(totals ? { totals } : 'Dry run. Nothing was sent.');
    if (totals && (totals.failed > 0 || totals.notReached > 0)) process.exitCode = 1;
  })
  .catch((error) => {
    console.error('Stopped:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
