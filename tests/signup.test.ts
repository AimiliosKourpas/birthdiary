import { beforeEach, describe, expect, it, vi } from 'vitest';

// Sign-up must work without any signed-out access to the database.
const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  signedOutDatabase: vi.fn(),
  update: vi.fn(),
  filters: [] as unknown[][],
  updateError: null as null | { message: string },
}));

vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock('@/utils/supabase/server', () => ({
  createClient: async () => ({ auth: { signUp: mocks.signUp }, from: mocks.signedOutDatabase }),
}));
vi.mock('@/utils/supabase/adminClient', () => ({
  adminSupabase: {
    from: () => ({
      update: (values: unknown) => {
        mocks.update(values);
        return {
          eq: (...eq: unknown[]) => ({
            is: async (...is: unknown[]) => {
              mocks.filters.push(eq, is);
              return { error: mocks.updateError };
            },
          }),
        };
      },
    }),
  },
}));

import { signup } from '@/lib/auth-actions';

const form = (birthdate = '2000-05-10') => {
  const data = new FormData();
  data.set('full_name', 'Maria');
  data.set('email', 'maria@real.org');
  data.set('password', 'not-a-real-password');
  data.set('birthdate', birthdate);
  return data;
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.filters.length = 0;
  mocks.updateError = null;
  mocks.signUp.mockResolvedValue({ data: { user: { id: 'new' }, session: null }, error: null });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('sign-up', () => {
  it('asks the person to confirm their email, and passes the birth date on', async () => {
    await expect(signup(form())).rejects.toThrow('redirect:/about?confirmEmail=1');
    expect(mocks.signUp.mock.calls[0][0].options.data).toMatchObject({
      full_name: 'Maria',
      birthdate: '2000-05-10',
    });
  });

  it('never touches the database as a signed-out visitor', async () => {
    await expect(signup(form())).rejects.toThrow('redirect:');
    expect(mocks.signedOutDatabase).not.toHaveBeenCalled();
  });

  it('only fills in a missing birth date: it never overwrites one', async () => {
    await expect(signup(form())).rejects.toThrow('redirect:');
    expect(mocks.update).toHaveBeenCalledWith({ full_name: 'Maria', birthdate: '2000-05-10' });
    expect(mocks.filters).toEqual([['id', 'new'], ['birthdate', null]]);
  });

  it('still succeeds if that last step fails', async () => {
    mocks.updateError = { message: 'down' };
    await expect(signup(form())).rejects.toThrow('redirect:/about?confirmEmail=1');
  });

  it('shows the reason when sign-up is refused, and saves nothing', async () => {
    mocks.signUp.mockResolvedValue({ data: { user: null }, error: { message: 'Weak password' } });
    expect(await signup(form())).toEqual({ error: 'Weak password' });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('refuses an ambiguous birth date before creating an account', async () => {
    expect(await signup(form('10/05/2000'))).toHaveProperty('error');
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
});
