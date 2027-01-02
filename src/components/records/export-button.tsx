'use client';

import { useState } from 'react';
import { PendingLabel } from '@/components/ui/submit-button';

/**
 * Export is a fetch, not a form post, so `useFormStatus` cannot see it: the
 * button keeps its own pending state for as long as the file is being built,
 * downloaded and handed to the browser, then returns to normal whether that
 * worked or failed. The label swaps inside the shared fixed grid, so the header
 * keeps its width while the text changes.
 */
export function ExportButton({
  href,
  label,
  fallbackName,
  className = '',
}: {
  href: string;
  label: string;
  /** Used only when the response arrives without a filename of its own. */
  fallbackName: string;
  className?: string;
}) {
  const [pending, setPending] = useState(false);

  async function download() {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch(href, { cache: 'no-store' });
      if (!response.ok) throw new Error(`export failed with ${response.status}`);

      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') ?? '';
      const named = /filename="?([^";]+)"?/.exec(disposition);
      const name = named?.[1] ?? fallbackName;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Nothing is downloaded; the button comes back so it can be pressed again.
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={pending}
      aria-busy={pending}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <PendingLabel pending={pending}>{label}</PendingLabel>
    </button>
  );
}
