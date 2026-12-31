import type { ReactNode } from 'react';
import { IconEmpty } from './icons';

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-subtle text-faint">
        <IconEmpty />
      </span>
      <p className="mt-1 text-[14px] font-semibold text-fg-2">{title}</p>
      {body ? (
        <p className="max-w-sm text-[12.5px] leading-relaxed text-muted-2">{body}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
