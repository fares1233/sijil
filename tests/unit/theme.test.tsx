import { NextIntlClientProvider } from 'next-intl';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { parseTheme, THEME_COOKIE } from '@/lib/theme';
import { ThemeToggle } from '@/components/layout/theme-toggle';

const messages = {
  theme: {
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
  },
};

function renderToggle(theme: 'light' | 'dark') {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ThemeToggle theme={theme} />
    </NextIntlClientProvider>,
  );
}

/** What the server does before the first paint: the cookie becomes the attribute. */
function paint(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/`;
}

function cookieTheme() {
  const match = document.cookie.match(new RegExp(`${THEME_COOKIE}=([^;]+)`));
  return match?.[1];
}

describe('theme', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.cookie = `${THEME_COOKIE}=; path=/; max-age=0`;
  });

  it('defaults to light and only accepts the two known values', () => {
    expect(parseTheme(undefined)).toBe('light');
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('sepia')).toBe('light');
  });

  it('names the mode it will switch to', () => {
    paint('light');
    renderToggle('light');
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute(
      'aria-label',
      'Switch to dark mode',
    );
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-theme-current', 'light');
  });

  it('flips the attribute on <html> and remembers the choice in the cookie', async () => {
    paint('light');
    renderToggle('light');
    await userEvent.click(screen.getByTestId('theme-toggle'));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(cookieTheme()).toBe('dark');
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-theme-current', 'dark');
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute(
      'aria-label',
      'Switch to light mode',
    );
  });

  it('goes back to light from dark', async () => {
    paint('dark');
    renderToggle('dark');
    await userEvent.click(screen.getByTestId('theme-toggle'));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(cookieTheme()).toBe('light');
  });

  /**
   * The regression this file exists for: the first version derived the next
   * theme from the server prop, which a click does not change, so the second
   * press wrote the same value again and dark mode was a one-way door.
   */
  it('keeps toggling on every press, not just the first', async () => {
    paint('light');
    renderToggle('light');
    const button = screen.getByTestId('theme-toggle');

    const seen: string[] = [];
    for (let press = 0; press < 6; press += 1) {
      await userEvent.click(button);
      seen.push(`${document.documentElement.dataset.theme}/${cookieTheme()}`);
    }

    expect(seen).toEqual([
      'dark/dark',
      'light/light',
      'dark/dark',
      'light/light',
      'dark/dark',
      'light/light',
    ]);
  });

  it('starts from the attribute the server painted, whatever the prop says', async () => {
    // A stale prop (dark) over a document that is already light: the document wins.
    paint('light');
    renderToggle('dark');

    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-theme-current', 'light');
    await userEvent.click(screen.getByTestId('theme-toggle'));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('survives a reload: the saved cookie is what the next request paints', async () => {
    paint('light');
    const first = renderToggle('light');
    await userEvent.click(screen.getByTestId('theme-toggle'));
    const saved = cookieTheme();
    first.unmount();

    // A reload throws the client state away; the server reads the cookie again.
    expect(saved).toBe('dark');
    paint(saved as 'dark');
    renderToggle(parseTheme(saved));
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-theme-current', 'dark');

    await userEvent.click(screen.getByTestId('theme-toggle'));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
