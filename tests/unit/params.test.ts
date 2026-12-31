import { describe, expect, it } from 'vitest';
import {
  baseParams,
  hasFilters,
  hrefWith,
  nextSort,
  parseAuditQuery,
  parsePage,
  parseRequestQuery,
  withParams,
} from '@/lib/params';

describe('parseRequestQuery', () => {
  it('falls back to sane defaults with an empty URL', () => {
    const query = parseRequestQuery({});
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(25);
    expect(query.search).toBeUndefined();
    expect(query.status).toEqual([]);
    expect(query.sort).toEqual({ field: 'created_at', direction: 'desc' });
  });

  it('reads filters, sort and page from the URL', () => {
    const query = parseRequestQuery({
      q: 'موقع',
      status: 'done,waiting',
      priority: 'high',
      client: 'client-1',
      sort: 'amount',
      dir: 'asc',
      page: '3',
    });

    expect(query.search).toBe('موقع');
    expect(query.status).toEqual(['done', 'waiting']);
    expect(query.priority).toEqual(['high']);
    expect(query.clientId).toBe('client-1');
    expect(query.sort).toEqual({ field: 'amount', direction: 'asc' });
    expect(query.page).toBe(3);
  });

  it('drops unknown enum values instead of passing them to the database', () => {
    const query = parseRequestQuery({ status: 'done,deleted,__proto__', sort: 'password' });
    expect(query.status).toEqual(['done']);
    expect(query.sort?.field).toBe('created_at');
  });

  it('never returns a page below one', () => {
    expect(parsePage('-4')).toBe(1);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage('0')).toBe(1);
  });
});

describe('parseAuditQuery', () => {
  it('accepts only known tables and actions', () => {
    expect(parseAuditQuery({ table: 'requests', action: 'update' })).toMatchObject({
      table: 'requests',
      action: 'update',
    });
    expect(parseAuditQuery({ table: 'users', action: 'drop' })).toMatchObject({
      table: undefined,
      action: undefined,
    });
  });
});

describe('nextSort', () => {
  it('flips direction when the same column is clicked', () => {
    expect(nextSort({ field: 'amount', direction: 'desc' }, 'amount')).toEqual({
      field: 'amount',
      direction: 'asc',
    });
  });

  it('starts dates and amounts descending, text ascending', () => {
    expect(nextSort({ field: 'created_at', direction: 'desc' }, 'due_date').direction).toBe('desc');
    expect(nextSort({ field: 'created_at', direction: 'desc' }, 'title').direction).toBe('asc');
  });
});

describe('query helpers', () => {
  it('removes a key when the override is empty and keeps the rest', () => {
    const base = baseParams({ q: 'x', status: 'done', page: '2' });
    expect(withParams(base, { page: null, status: 'waiting' })).toEqual({ q: 'x', status: 'waiting' });
  });

  it('builds a URL without a locale prefix', () => {
    expect(hrefWith('/requests', { status: 'done' })).toBe('/requests?status=done');
    expect(hrefWith('/requests', {})).toBe('/requests');
  });

  it('knows when filters are active', () => {
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ page: '2' })).toBe(false);
    expect(hasFilters({ status: 'done' })).toBe(true);
  });
});
