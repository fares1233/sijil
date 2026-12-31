import type { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-fg">{title}</h1>
        {subtitle ? <p className="mt-1 text-[13px] text-muted-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section
      id={id}
      className={`overflow-hidden rounded-card border border-line bg-surface shadow-[0_1px_2px_rgba(15,28,33,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}
