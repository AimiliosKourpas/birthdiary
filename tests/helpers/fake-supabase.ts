// A tiny in-memory stand-in for the parts of the Supabase client the
// routes use. Records every write, so tests can assert on what was saved.

type Row = Record<string, unknown>;
export type Write = { table: string; kind: 'insert' | 'update' | 'upsert' | 'delete'; values?: unknown };

export function fakeSupabase(
  tables: Record<string, Row[]>,
  { user = { id: 'me' } as { id: string } | null, failing = [] as string[], missing = [] as string[] } = {}
) {
  const writes: Write[] = [];

  function from(table: string) {
    const filters: ((row: Row) => boolean)[] = [];
    const run = () =>
      missing.includes(table)
        ? { data: null, error: { code: 'PGRST205', message: `no table ${table}` } }
        : failing.includes(table)
        ? { data: null, error: { message: `${table} is down` } }
        : { data: (tables[table] ?? []).filter((row) => filters.every((f) => f(row))), error: null };
    const one = () => {
      const result = run();
      return { data: result.data?.[0] ?? null, error: result.error };
    };
    const write = (kind: Write['kind']) => (values?: unknown) => {
      writes.push({ table, kind, values });
      return query;
    };

    const query = {
      select: () => query,
      eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
      neq: () => query,
      not: (column: string) => (filters.push((row) => row[column] != null), query),
      order: () => query,
      single: async () => one(),
      maybeSingle: async () => one(),
      insert: write('insert'),
      update: write('update'),
      upsert: write('upsert'),
      delete: write('delete'),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve),
    };
    return query;
  }

  return {
    from,
    writes,
    auth: { getUser: async () => ({ data: { user }, error: null }) },
  };
}
