/**
 * The email_preferences table (supabase/proposed/2-email-preferences.sql)
 * holds choices that came after the original on/off switch:
 *   early_reminders - the email 3 days ahead. Off until someone turns it on.
 *   announcements   - product news. On until someone turns it off.
 *
 * Until that SQL has been run the table does not exist. Everything that
 * reads it uses this to carry on as if nobody had chosen anything.
 */
export function isMissingTable(error: { code?: string } | null | undefined) {
  return error?.code === '42P01' || error?.code === 'PGRST205';
}
