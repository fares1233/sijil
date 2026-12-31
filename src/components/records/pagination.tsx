import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { hrefWith, withParams, type QueryObject } from '@/lib/params';
import { IconChevron } from '@/components/ui/icons';

function pageList(page: number, pageCount: number): Array<number | 'gap'> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, pageCount, page, page - 1, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((value) => pages.add(value));
  if (page >= pageCount - 2) [pageCount - 1, pageCount - 2, pageCount - 3].forEach((v) => pages.add(v));

  const sorted = [...pages].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - (sorted[index - 1] as number) > 1) out.push('gap');
    out.push(value);
  });
  return out;
}

export async function Pagination({
  pathname,
  page,
  pageCount,
  base,
}: {
  pathname: string;
  page: number;
  pageCount: number;
  base: QueryObject;
}) {
  const t = await getTranslations('common');
  if (pageCount <= 1) return null;

  const itemClass =
    'nums inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-[12.5px] transition';
  const idle = 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg';
  const current = 'border-brand-600 bg-brand-600 text-white';

  return (
    <nav
      aria-label={t('pagination')}
      className="flex items-center justify-between gap-2 border-t border-line-soft px-3 py-2.5"
    >
      <span className="nums text-[12px] text-muted-2">
        {t('pageOf', { page, pageCount })}
      </span>

      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link
            href={hrefWith(pathname, withParams(base, { page: page - 1 }))}
            aria-label={t('prev')}
            className={`${itemClass} ${idle}`}
          >
            <IconChevron width={14} height={14} className="rotate-180 rtl:rotate-0" />
          </Link>
        ) : (
          <span className={`${itemClass} cursor-not-allowed border-line-soft text-faint-2`}>
            <IconChevron width={14} height={14} className="rotate-180 rtl:rotate-0" />
          </span>
        )}

        {pageList(page, pageCount).map((entry, index) =>
          entry === 'gap' ? (
            <span key={`gap-${index}`} className="px-1 text-faint">
              …
            </span>
          ) : (
            <Link
              key={entry}
              href={hrefWith(pathname, withParams(base, { page: entry }))}
              aria-current={entry === page ? 'page' : undefined}
              className={`${itemClass} ${entry === page ? current : idle}`}
            >
              {entry}
            </Link>
          ),
        )}

        {page < pageCount ? (
          <Link
            href={hrefWith(pathname, withParams(base, { page: page + 1 }))}
            aria-label={t('next')}
            className={`${itemClass} ${idle}`}
          >
            <IconChevron width={14} height={14} className="rtl:-scale-x-100" />
          </Link>
        ) : (
          <span className={`${itemClass} cursor-not-allowed border-line-soft text-faint-2`}>
            <IconChevron width={14} height={14} className="rtl:-scale-x-100" />
          </span>
        )}
      </div>
    </nav>
  );
}
