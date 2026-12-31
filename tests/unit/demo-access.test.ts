import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoAccessEnabled, demoAccountFor } from '@/lib/demo-access';
import { signInAsRole, type DemoAccessState } from '@/app/[locale]/signin/actions';

const INITIAL: DemoAccessState = { status: 'idle' };

function form(role: string, locale = 'en') {
  const data = new FormData();
  data.set('role', role);
  data.set('locale', locale);
  return data;
}

describe('demo access: the flag', () => {
  it('is on only when the variable is exactly 1', () => {
    expect(demoAccessEnabled('1')).toBe(true);
    expect(demoAccessEnabled(undefined)).toBe(false);
    expect(demoAccessEnabled('')).toBe(false);
    expect(demoAccessEnabled('0')).toBe(false);
    expect(demoAccessEnabled('true')).toBe(false);
    expect(demoAccessEnabled('yes')).toBe(false);
  });
});

describe('demo access: the accounts', () => {
  it('maps each slot to the documented demo account', () => {
    expect(demoAccountFor('manager')?.email).toBe('manager@sijil.app');
    expect(demoAccountFor('employee')?.email).toBe('employee@sijil.app');
    expect(demoAccountFor('viewer')?.email).toBe('viewer@sijil.app');
    expect(demoAccountFor('manager')?.password).toBeTruthy();
  });

  it('answers nothing for a slot that is not one of the three', () => {
    expect(demoAccountFor('owner')).toBeNull();
    expect(demoAccountFor('')).toBeNull();
    expect(demoAccountFor('MANAGER')).toBeNull();
  });
});

describe('demo access: the action guard', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('refuses to sign anyone in when the flag is absent', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_ACCESS', '');
    await expect(signInAsRole(INITIAL, form('manager'))).resolves.toEqual({
      status: 'error',
      error: 'demoDisabled',
    });
  });

  it('refuses when the flag is off even for a valid slot', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_ACCESS', '0');
    await expect(signInAsRole(INITIAL, form('viewer'))).resolves.toEqual({
      status: 'error',
      error: 'demoDisabled',
    });
  });

  it('refuses an unknown slot before it reaches Supabase', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_ACCESS', '1');
    await expect(signInAsRole(INITIAL, form('owner'))).resolves.toEqual({
      status: 'error',
      error: 'unknown',
    });
  });
});
