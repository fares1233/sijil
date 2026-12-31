'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import type { Profile } from '@/lib/data/types';
import { initials } from '@/lib/format';
import { can } from '@/lib/auth/roles';
import {
  IconClose,
  IconGrid,
  IconHistory,
  IconInbox,
  IconMenu,
  IconShield,
  IconUsers,
} from '@/components/ui/icons';
import type { DataSource } from '@/lib/data/source';
import { signOutSupabase } from '@/lib/auth/actions';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';
import type { Theme } from '@/lib/theme';

const NAV = [
  { href: '/', key: 'dashboard', Icon: IconGrid },
  { href: '/requests', key: 'requests', Icon: IconInbox },
  { href: '/clients', key: 'clients', Icon: IconUsers },
  { href: '/audit', key: 'audit', Icon: IconHistory },
  { href: '/users', key: 'users', Icon: IconShield },
] as const;

/** Which nav item needs which permission. Items with no entry are for everyone. */
const NAV_PERMISSION = {
  '/audit': 'audit.read',
  '/users': 'users.manage',
} as const satisfies Record<string, 'audit.read' | 'users.manage'>;

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The identity, from public/brand.
 *
 * The lockup is a single outlined artwork, so the mark and the wordmark can
 * never drift apart or reflow: the Arabic lockup carries the mark on the right,
 * the English one on the left, and each is swapped for its white twin on a dark
 * surface. The artwork itself is never recoloured or redrawn here.
 */
function Brand({ size = 'header', tagline = false }: { size?: 'header' | 'doorway'; tagline?: boolean }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const art = locale === 'en' ? 'en' : 'ar';
  const height = size === 'doorway' ? 44 : 30;

  return (
    <div className="flex flex-col gap-1">
      <span className="block" style={{ height }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- outlined SVG artwork, not a photo to optimise */}
        <img
          src={`/brand/sijil-lockup-${art}.svg`}
          alt={t('appName')}
          width={height * 2.7}
          height={height}
          style={{ height }}
          className="block w-auto dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- outlined SVG artwork, not a photo to optimise */}
        <img
          src={`/brand/sijil-lockup-${art}-white.svg`}
          alt=""
          aria-hidden
          width={height * 2.7}
          height={height}
          style={{ height }}
          className="hidden w-auto dark:block"
        />
      </span>
      {tagline ? (
        <span className="block text-[11px] leading-tight text-muted-2">{t('appTagline')}</span>
      ) : null}
    </div>
  );
}

function NavList({ onNavigate, role }: { onNavigate?: () => void; role: Profile['role'] }) {
  const t = useTranslations('nav');
  const pathname = usePathname();

  return (
    <nav aria-label={t('mainMenu')} className="flex flex-col gap-1">
      {NAV.filter((item) => {
        const permission = NAV_PERMISSION[item.href as keyof typeof NAV_PERMISSION];
        return permission ? can(role, permission) : true;
      }).map(({ href, key, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={[
              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition',
              active
                ? 'bg-brand-50 dark:bg-brand-500/15 text-brand-700 dark:text-brand-300'
                : 'text-muted hover:bg-subtle hover:text-fg',
            ].join(' ')}
          >
            <Icon
              width={18}
              height={18}
              className={active ? 'text-brand-600 dark:text-brand-300' : 'text-faint group-hover:text-muted'}
            />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard({ user, authMode }: { user: Profile; authMode: DataSource }) {
  const t = useTranslations('roles');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  return (
    <div
      data-testid="user-card"
      className="flex items-center gap-2.5 rounded-xl border border-line bg-surface p-2.5"
    >
      <span
        aria-hidden
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-inverse text-[12px] font-semibold text-white"
      >
        {initials(user.full_name)}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[13px] font-semibold text-fg">
          {user.full_name}
        </span>
        <span className="block text-[11px] text-muted-2">
          {authMode === 'supabase' ? t(user.role) : `${t(user.role)} · ${tCommon('demoUser')}`}
        </span>
        {authMode === 'supabase' ? (
          <form action={signOutSupabase}>
            <input type="hidden" name="locale" value={locale} />
            <button
              type="submit"
              data-testid="sign-out"
              className="mt-0.5 block text-[11px] font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800 dark:hover:text-brand-200"
            >
              {tCommon('signOut')}
            </button>
          </form>
        ) : (
          <Link
            href="/signin"
            data-testid="switch-account"
            className="mt-0.5 block text-[11px] font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800 dark:hover:text-brand-200"
          >
            {tCommon('switchAccount')}
          </Link>
        )}
      </span>
    </div>
  );
}

export function AppShell({
  user,
  authMode = 'mock',
  theme,
  children,
}: {
  user: Profile | null;
  authMode?: DataSource;
  theme: Theme;
  children: ReactNode;
}) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  // The sign-in screen is a doorway, not a page inside the app: no sidebar, no
  // nav, no user card. It renders full-page so the choice is the only thing on
  // screen. Declared after the hooks so the hook order stays stable.
  if (pathname === '/signin') {
    return (
      <div className="flex min-h-screen flex-col bg-canvas px-4 py-8">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          <Brand size="doorway" tagline />
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} />
            <LanguageSwitcher />
          </div>
        </div>
        <div className="flex flex-1 items-center">
          <div className="w-full">{children}</div>
        </div>
      </div>
    );
  }

  // No session yet: the proxy sends visitors to /signin, so this is the
  // doorway rendered on its own, without a sidebar to a user we do not have.
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas px-4 py-8">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          <Brand size="doorway" tagline />
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} />
            <LanguageSwitcher />
          </div>
        </div>
        <div className="flex flex-1 items-center">
          <div className="w-full">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 border-e border-line bg-surface px-4 py-5 lg:flex">
        <Brand tagline />
        <NavList role={user.role} />
        <div className="mt-auto space-y-3">
          {authMode === 'mock' ? (
            <p className="rounded-lg bg-canvas p-2.5 text-[11px] leading-relaxed text-muted-2">
              {tCommon('mockNotice')}
            </p>
          ) : null}
          <UserCard user={user} authMode={authMode} />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted lg:hidden"
            aria-label={t('openMenu')}
            aria-expanded={open}
          >
            <IconMenu width={18} height={18} />
          </button>

          <div className="lg:hidden">
            <Brand />
          </div>

          <div className="ms-auto flex items-center gap-2">
            <ThemeToggle theme={theme} />
            <LanguageSwitcher />
            <span className="hidden h-9 w-9 place-items-center rounded-full bg-inverse text-[12px] font-semibold text-white sm:grid">
              {initials(user.full_name)}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label={t('closeMenu')}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-slate-900/40"
          />
          <div className="absolute inset-y-0 start-0 flex w-[17rem] max-w-[85vw] flex-col gap-6 border-e border-line bg-surface px-4 py-5 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-2 hover:bg-subtle"
                aria-label={t('closeMenu')}
              >
                <IconClose width={18} height={18} />
              </button>
            </div>
            <NavList role={user.role} onNavigate={() => setOpen(false)} />
            <div className="mt-auto space-y-3">
              {authMode === 'mock' ? (
                <p className="rounded-lg bg-canvas p-2.5 text-[11px] leading-relaxed text-muted-2">
                  {tCommon('mockNotice')}
                </p>
              ) : null}
              <UserCard user={user} authMode={authMode} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
