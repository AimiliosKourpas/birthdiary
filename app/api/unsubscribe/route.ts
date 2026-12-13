import { adminSupabase } from '@/utils/supabase/adminClient';
import { isMissingTable } from '@/lib/email/preferences';
import { readUnsubscribeLink } from '@/lib/email/unsubscribe';

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · BirthDiary</title><style>:root{color-scheme:light dark}body{font-family:system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f4fe;color:#1f1535}main{max-width:26rem;margin:1rem;padding:2rem;border-radius:1.5rem;background:#fff;border:1px solid #e6dcfa;text-align:center}button{font:inherit;font-weight:700;color:#fff;background:#7c3aed;border:0;border-radius:999px;padding:.8rem 1.5rem;cursor:pointer}a{color:#6d28d9}@media(prefers-color-scheme:dark){body{background:#130e1f;color:#f4f0fd}main{background:#1e1731;border-color:#372b55}a{color:#b79cff}}</style></head><body><main><h1>${title}</h1>${body}</main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        // The address holds a personal token: never pass it on to other sites,
        // and never let another site load this page in a frame.
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
      },
    }
  );
}

const badLink = () =>
  page(
    'This link doesn’t work',
    '<p>You can turn birthday emails off in <a href="/profile">your profile</a>.</p>',
    400
  );

const COPY = {
  birthdays: {
    ask: 'Turn off birthday emails?',
    detail: 'You won’t get birthday emails from BirthDiary any more. Your saved birthdays stay safe.',
    done: 'Birthday emails are off',
    after: 'You can turn them back on any time in <a href="/profile">your profile</a>.',
  },
  announcements: {
    ask: 'Turn off BirthDiary news?',
    detail: 'You won’t get news about BirthDiary any more. Birthday emails stay as they are.',
    done: 'BirthDiary news is off',
    after: 'Birthday emails stay as they are.',
  },
};

const readLink = (req: Request) => readUnsubscribeLink(req.url, process.env.CRON_SECRET);

// Opening the link changes nothing: email scanners open every link. Only
// the button below, or the inbox's own Unsubscribe button, sends a POST.
export async function GET(req: Request) {
  const link = readLink(req);
  if (!link) return badLink();

  const copy = COPY[link.kind];
  return page(
    copy.ask,
    `<p>${copy.detail}</p><form method="post"><button>Turn off emails</button></form>`
  );
}

export async function POST(req: Request) {
  const link = readLink(req);
  if (!link) return badLink();

  const { userId, kind } = link;
  const errors = [];

  if (kind === 'birthdays') {
    const { error } = await adminSupabase
      .from('profile_settings')
      .upsert({ user_id: userId, notifications_enabled: false }, { onConflict: 'user_id' });
    errors.push(error);
  }

  const { error } = await adminSupabase
    .from('email_preferences')
    .upsert(
      kind === 'birthdays'
        ? { user_id: userId, early_reminders: false }
        : { user_id: userId, announcements: false },
      { onConflict: 'user_id' }
    );
  // Before the table exists nobody can have early reminders, so there is
  // nothing to turn off. News is different: it must be recorded.
  if (!(kind === 'birthdays' && isMissingTable(error))) errors.push(error);

  // 23503: the account is already deleted, so no emails can follow.
  const failure = errors.find((e) => e && e.code !== '23503');
  if (failure) {
    console.error(`Unsubscribe failed for user ${userId}:`, failure.message);
    return page('Something went wrong', '<p>Please try again in a moment.</p>', 500);
  }

  return page(COPY[kind].done, `<p>${COPY[kind].after}</p>`);
}
