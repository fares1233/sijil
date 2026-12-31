'use client';

import { useFormStatus } from 'react-dom';
import { useTranslations } from 'next-intl';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * A label that turns into the shared "Loading…" text while an action is in
 * flight.
 *
 * Both labels sit in the same grid cell, so the cell is as wide as the longer
 * of the two and the button keeps its width when the text changes: nothing
 * around it moves while the action runs.
 */
export function PendingLabel({ pending, children }: { pending: boolean; children: ReactNode }) {
  const t = useTranslations('common');

  return (
    <span className="inline-grid">
      <span className={`col-start-1 row-start-1 ${pending ? 'invisible' : ''}`} aria-hidden={pending || undefined}>
        {children}
      </span>
      <span className={`col-start-1 row-start-1 ${pending ? '' : 'invisible'}`} aria-hidden={!pending || undefined}>
        {t('loading')}
      </span>
    </span>
  );
}

/**
 * A submit button that knows its own pending state.
 *
 * Inside a form with an action, `useFormStatus` reports the action; a caller
 * that already holds the state (useActionState, useTransition) passes it in
 * with `pending`. Either way the button disables itself, swaps its label for
 * "Loading…", and comes back when the action settles. The disabled look is the
 * same everywhere: dimmed, with the cursor saying why.
 */
export function SubmitButton({
  children,
  className = '',
  pending,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; pending?: boolean }) {
  const formStatus = useFormStatus();
  const isPending = pending ?? formStatus.pending;

  return (
    <button
      {...rest}
      type="submit"
      disabled={disabled || isPending}
      aria-busy={isPending}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <PendingLabel pending={isPending}>{children}</PendingLabel>
    </button>
  );
}
