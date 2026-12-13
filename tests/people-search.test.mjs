// Run with: node --test tests/people-search.test.mjs
//
// Uses Node's built-in test runner, so the hotfix adds no packages. The
// real routes run against a made-up database: nothing here uses a network.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, describe, it } from 'node:test';

const root = new URL('../', import.meta.url);
const stub = (code) => `data:text/javascript,${encodeURIComponent(code)}`;

registerHooks({
  resolve(name, context, next) {
    if (name === '@/utils/supabase/server')
      return { url: stub('export const createClient = async () => globalThis.t.signedIn;'), shortCircuit: true };
    if (name === '@/utils/supabase/adminClient')
      return { url: stub('export const adminSupabase = { from: (x) => globalThis.t.admin(x) };'), shortCircuit: true };
    if (name.startsWith('@/')) return next(new URL(`${name.slice(2)}.ts`, root).href, context);
    if (name === 'next/server') return next('next/server.js', context);
    return next(name, context);
  },
});

const { GET } = await import('../app/api/profile/search/route.ts');
const { POST } = await import('../app/api/friends/add/route.ts');
const rules = await import('../lib/people-search.ts');

const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const PEOPLE = [
  { id: id(1), full_name: 'Maria Test', email: 'maria_t@example.com', birthdate: '2000-05-10' },
  { id: id(2), full_name: 'Μαρία Δοκιμή', email: 'mariaxt@example.com', birthdate: '1990-12-31' },
  { id: id(3), full_name: "Pat O'Test", email: 'pat@example.com', birthdate: null },
];

// LIKE as the database does it: % is anything, _ any character, \ escapes.
function like(pattern, value) {
  const source = pattern.replace(/\\(.)|[%_]|[.*+?^${}()|[\]\\]/g, (m, escaped) =>
    escaped ? `\\x${escaped.charCodeAt(0).toString(16)}` : m === '%' ? '.*' : m === '_' ? '.' : `\\${m}`
  );
  return new RegExp(`^${source}$`, 'is').test(value);
}

function table(log) {
  let rows = PEOPLE;
  let columns = [];
  const pick = () => rows.map((r) => Object.fromEntries(columns.map((c) => [c, r[c]])));
  const error = () => (t.adminError ? { message: 'secret database detail' } : null);
  const query = {
    select: (c) => ((columns = c.split(', ')), log.push(c), query),
    neq: (c, v) => ((rows = rows.filter((r) => r[c] !== v)), query),
    eq: (c, v) => ((rows = rows.filter((r) => r[c] === v)), query),
    ilike: (c, p) => ((rows = rows.filter((r) => like(p, r[c]))), query),
    limit: (n) => ((rows = rows.slice(0, n)), query),
    maybeSingle: async () => ({ data: pick()[0] ?? null, error: error() }),
    then: (ok) => Promise.resolve({ data: error() ? null : pick(), error: error() }).then(ok),
  };
  return query;
}

let person = 0;
beforeEach(() => {
  console.error = () => {};
  globalThis.t = {
    adminError: false,
    reads: [],
    saved: [],
    user: { id: `${id(9).slice(0, -3)}${100 + person++}` }, // new each test: fresh rate limits
    admin: () => table(t.reads),
    signedIn: {
      auth: { getUser: async () => ({ data: { user: t.user }, error: null }) },
      from: (name) => {
        assert.equal(name, 'friends', 'the visitor’s own access must never read profiles');
        return { insert: async (row) => (t.saved.push(row), { error: t.saveError ?? null }) };
      },
    },
  };
});

const search = async (q) => {
  const res = await GET(new Request(`http://x/api?q=${encodeURIComponent(q)}`));
  return { status: res.status, ...(await res.json()) };
};
const add = async (body) => {
  const res = await POST(new Request('http://x/api', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
  return { status: res.status, ...(await res.json()) };
};
const names = (r) => r.profiles.map((p) => p.full_name);

describe('search', () => {
  it('needs sign-in, and reads nothing otherwise', async () => {
    t.user = null;
    assert.equal((await search('maria')).status, 401);
    assert.deepEqual(t.reads, []);
  });

  for (const q of ['', ' ', 'a', 'ma', '%', '%%%', '***', '___', '%a%', '\\\\\\', '@@@', '.com'.slice(0, 1), ',()'])
    it(`${JSON.stringify(q)} cannot list people`, async () => {
      assert.deepEqual((await search(q)).profiles, []);
      assert.deepEqual(t.reads, []);
    });

  it('finds part of a name, in Greek and with an apostrophe too', async () => {
    assert.deepEqual(names(await search('mari')), ['Maria Test']);
    assert.deepEqual(names(await search('ΜΑΡΊΑ')), ['Μαρία Δοκιμή']);
    assert.deepEqual(names(await search("O'Test")), ["Pat O'Test"]);
  });

  it('does not find people by part of an email address', async () => {
    for (const q of ['example', 'example.com', '@example.com', 'maria_t', 'pat@']) assert.deepEqual(names(await search(q)), []);
  });

  it('finds a whole email address, and _ is not a wildcard', async () => {
    assert.deepEqual(names(await search('MARIA_T@example.com')), ['Maria Test']);
    assert.deepEqual(names(await search('mari__t@example.com')), []);
  });

  it('returns only id, name and a masked address', async () => {
    assert.deepEqual((await search('maria')).profiles, [{ id: id(1), full_name: 'Maria Test', email: 'm•••@example.com' }]);
    assert.deepEqual([...new Set(t.reads)], ['id, full_name, email']);
  });

  it('never returns yourself', async () => {
    t.user = { id: id(1) };
    assert.deepEqual(names(await search('maria')), []);
  });

  it('slows down bulk searching, for that person only', async () => {
    for (let i = 0; i < 40; i++) assert.equal((await search('maria')).status, 200);
    assert.equal((await search('maria')).status, 429);
    t.user = { id: id(8) };
    assert.equal((await search('maria')).status, 200);
  });

  it('keeps database errors private', async () => {
    t.adminError = true;
    const r = await search('maria');
    assert.equal(r.status, 500);
    assert.doesNotMatch(JSON.stringify(r), /secret/);
  });
});

describe('adding a friend', () => {
  it('needs sign-in, and reads and saves nothing otherwise', async () => {
    t.user = null;
    assert.equal((await add({ linkedProfileId: id(1) })).status, 401);
    assert.deepEqual([t.reads, t.saved], [[], []]);
  });

  it('from search: copies that one person, saved under your own account', async () => {
    const r = await add({ linkedProfileId: id(1), owner_id: id(2) });
    assert.deepEqual(r, { status: 200, success: true });
    assert.deepEqual(t.saved, [{ owner_id: t.user.id, linked_profile_id: id(1), name: 'Maria Test', birthday: '2000-05-10' }]);
    assert.deepEqual(t.reads, ['full_name, birthdate']);
  });

  it('the reply never contains the person’s details', async () => {
    assert.doesNotMatch(JSON.stringify(await add({ linkedProfileId: id(1) })), /Maria|2000/);
  });

  it('refuses made-up, malformed and own ids', async () => {
    for (const bad of [id(7), 'x', '%', '*', 1, {}, [id(1)], `${id(1)},${id(2)}`, t.user.id, t.user.id.toUpperCase()])
      assert.equal((await add({ linkedProfileId: bad })).status, 404, String(bad));
    assert.deepEqual(t.saved, []);
  });

  it('explains when the person has no birthday', async () => {
    assert.match((await add({ linkedProfileId: id(3) })).error, /hasn’t added their birthday/);
  });

  it('slows down bulk adding', async () => {
    for (let i = 0; i < 10; i++) assert.equal((await add({ linkedProfileId: id(1) })).status, 200);
    assert.equal((await add({ linkedProfileId: id(1) })).status, 429);
  });

  it('by hand still works, and keeps the exact date', async () => {
    assert.equal((await add({ name: ' Alice ', birthday: '2000-05-10' })).status, 200);
    assert.deepEqual(t.saved, [{ owner_id: t.user.id, linked_profile_id: null, name: 'Alice', birthday: '2000-05-10' }]);
    assert.deepEqual(t.reads, []);
  });

  it('refuses bad input', async () => {
    for (const bad of ['not json', 'null', {}, { name: 'A' }, { name: ' ', birthday: '2000-05-10' }, { name: {}, birthday: '2000-05-10' }, { name: 'A', birthday: '10/05/2000' }, { name: 'A', birthday: '2001-02-29' }, { name: 'A'.repeat(201), birthday: '2000-05-10' }])
      assert.equal((await add(bad)).status, 400, JSON.stringify(bad));
    assert.deepEqual(t.saved, []);
  });

  it('keeps database errors private', async () => {
    t.saveError = { message: 'secret database detail' };
    const r = await add({ name: 'A', birthday: '2000-05-10' });
    assert.equal(r.status, 500);
    assert.doesNotMatch(JSON.stringify(r), /secret/);
  });
});

describe('rules', () => {
  it('dates are real calendar dates', () => {
    for (const ok of ['2000-02-29', '1999-12-31']) assert.ok(rules.isCalendarDate(ok));
    for (const bad of ['2001-02-29', '2000-13-01', '2000-5-1', '', null, 5]) assert.ok(!rules.isCalendarDate(bad));
  });

  it('the limit resets after a minute', () => {
    const allow = rules.perMinute(1);
    assert.deepEqual([allow('a', 0), allow('a', 59_999), allow('a', 60_000)], [true, false, true]);
  });
});
