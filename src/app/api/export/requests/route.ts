import type { NextRequest } from 'next/server';
import ExcelJS from 'exceljs';
import ar from '@/messages/ar.json';
import en from '@/messages/en.json';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { parseRequestQuery } from '@/lib/params';

export const runtime = 'nodejs';

function csvCell(value: string | number | null) {
  const text = value === null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Exports the *filtered* set, not just the visible page: the same query parser
 * the table uses runs again with a large page size.
 */
export async function GET(request: NextRequest) {
  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'data.export')) {
    return new Response('Forbidden', { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') === 'en' ? 'en' : 'ar';
  const messages = locale === 'en' ? en : ar;
  const format = searchParams.get('format') === 'excel' ? 'excel' : 'csv';

  const sp: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    if (key !== 'format' && key !== 'locale') sp[key] = value;
  });

  const result = await repo.listRequests({
    ...parseRequestQuery(sp),
    page: 1,
    pageSize: 100_000,
  });

  const headers = [
    messages.columns.title,
    messages.columns.client,
    messages.columns.status,
    messages.columns.priority,
    messages.columns.amount,
    messages.columns.dueDate,
    messages.columns.assignee,
    messages.columns.createdAt,
    messages.columns.updatedAt,
  ];

  const rows = result.rows.map((row) => [
    row.title,
    row.client?.name ?? '',
    messages.requestStatus[row.status],
    messages.priority[row.priority],
    row.amount,
    row.due_date,
    row.assignee?.full_name ?? '',
    row.created_at.slice(0, 10),
    row.updated_at.slice(0, 10),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'excel') {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sijil';
    const sheet = workbook.addWorksheet(locale === 'ar' ? 'الطلبات' : 'Requests', {
      views: [{ rightToLeft: locale === 'ar', state: 'frozen', ySplit: 1 }],
    });

    sheet.columns = [
      { header: headers[0], key: 'title', width: 38 },
      { header: headers[1], key: 'client', width: 26 },
      { header: headers[2], key: 'status', width: 14 },
      { header: headers[3], key: 'priority', width: 12 },
      { header: headers[4], key: 'amount', width: 16, style: { numFmt: '#,##0' } },
      { header: headers[5], key: 'due', width: 14 },
      { header: headers[6], key: 'assignee', width: 22 },
      { header: headers[7], key: 'created', width: 14 },
      { header: headers[8], key: 'updated', width: 14 },
    ];

    rows.forEach((row) => sheet.addRow(row));

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0E4F57' },
    };
    headerRow.alignment = { vertical: 'middle' };

    sheet.getColumn('amount').numFmt = '#,##0';
    sheet.autoFilter = { from: 'A1', to: `I${rows.length + 1}` };

    const buffer = await workbook.xlsx.writeBuffer();
    return new Response(buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="sijil-requests-${stamp}.xlsx"`,
      },
    });
  }

  const csv = [headers.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))].join(
    '\r\n',
  );

  return new Response(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="sijil-requests-${stamp}.csv"`,
    },
  });
}

export const dynamic = 'force-dynamic';