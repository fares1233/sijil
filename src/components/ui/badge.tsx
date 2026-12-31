import type { ReactNode } from 'react';
import type { ClientStatus, Priority, RequestStatus } from '@/lib/data/types';

type Tone = 'sky' | 'amber' | 'violet' | 'emerald' | 'slate' | 'rose';

const TONES: Record<Tone, string> = {
  sky: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-200 dark:ring-sky-500/30',
  amber: 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 ring-amber-200 dark:ring-amber-500/30',
  violet: 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-200 dark:ring-violet-500/30',
  emerald: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-emerald-200 dark:ring-emerald-500/30',
  slate: 'bg-subtle text-muted ring-line',
  rose: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-200 dark:ring-rose-500/30',
};

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const REQUEST_STATUS_TONE: Record<RequestStatus, Tone> = {
  new: 'sky',
  in_progress: 'amber',
  waiting: 'violet',
  done: 'emerald',
  canceled: 'slate',
};

export function RequestStatusBadge({ status, label }: { status: RequestStatus; label: string }) {
  return <Badge tone={REQUEST_STATUS_TONE[status]}>{label}</Badge>;
}

const CLIENT_STATUS_TONE: Record<ClientStatus, Tone> = {
  active: 'emerald',
  paused: 'amber',
  archived: 'slate',
};

export function ClientStatusBadge({ status, label }: { status: ClientStatus; label: string }) {
  return <Badge tone={CLIENT_STATUS_TONE[status]}>{label}</Badge>;
}

const PRIORITY_DOT: Record<Priority, string> = {
  low: 'bg-slate-400',
  normal: 'bg-sky-500',
  high: 'bg-rose-500',
};

export function PriorityLabel({ priority, label }: { priority: Priority; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOT[priority]}`} />
      {label}
    </span>
  );
}
