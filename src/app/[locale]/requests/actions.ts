'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import type { Priority, RequestStatus } from '@/lib/data/types';
import type { CommentFormState, FormState } from '@/lib/forms/state';


const requestSchema = z
  .object({
    title: z.string().trim().min(3, 'titleMin').max(160, 'titleMin'),
    description: z.string().trim().max(2000).optional(),
    client_id: z.string().min(1, 'clientRequired'),
    status: z.enum(['new', 'in_progress', 'waiting', 'done', 'canceled']),
    priority: z.enum(['low', 'normal', 'high']),
    amount: z.string().trim().optional(),
    due_date: z.string().trim().optional(),
    assignee_id: z.string().trim().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.amount) {
      const amount = Number(value.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'amountInvalid' });
      }
    }
    if (value.due_date && Number.isNaN(Date.parse(value.due_date))) {
      ctx.addIssue({ code: 'custom', path: ['due_date'], message: 'dateInvalid' });
    }
  });

/**
 * Create or update a request.
 *
 * Validation runs on the server, the role is checked on the server, and the
 * repository is the only thing that touches data. The client form only renders
 * what came back.
 */
export async function saveRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'requests.write')) {
    return { status: 'error', errors: { _form: ['forbidden'] } };
  }

  const raw = {
    title: String(formData.get('title') ?? ''),
    description: String(formData.get('description') ?? ''),
    client_id: String(formData.get('client_id') ?? ''),
    status: String(formData.get('status') ?? 'new'),
    priority: String(formData.get('priority') ?? 'normal'),
    amount: String(formData.get('amount') ?? ''),
    due_date: String(formData.get('due_date') ?? ''),
    assignee_id: String(formData.get('assignee_id') ?? ''),
  };

  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: 'error', errors: parsed.error.flatten().fieldErrors };
  }

  const value = parsed.data;
  const input = {
    title: value.title,
    description: value.description ? value.description : null,
    client_id: value.client_id,
    status: value.status as RequestStatus,
    priority: value.priority as Priority,
    amount: value.amount ? Number(value.amount) : null,
    due_date: value.due_date ? value.due_date : null,
    assignee_id: value.assignee_id ? value.assignee_id : null,
  };

  const locale = String(formData.get('locale') ?? 'ar');
  const id = String(formData.get('id') ?? '');

  if (id) {
    await repo.updateRequest(id, input);
    revalidatePath(`/${locale}/requests`);
    revalidatePath(`/${locale}/requests/${id}`);
    redirect(`/${locale}/requests/${id}`);
  }

  const created = await repo.createRequest(input);
  revalidatePath(`/${locale}/requests`);
  redirect(`/${locale}/requests/${created.id}`);
}

export async function deleteRequest(formData: FormData) {
  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'requests.delete')) {
    throw new Error('FORBIDDEN');
  }

  const id = String(formData.get('id') ?? '');
  const locale = String(formData.get('locale') ?? 'ar');
  if (!id) throw new Error('MISSING_ID');

  await repo.deleteRequest(id);
  revalidatePath(`/${locale}/requests`);
  redirect(`/${locale}/requests`);
}

const commentSchema = z.string().trim().min(1, 'required').max(2000, 'required');

/**
 * Comments are append-only: no edit, no delete. The same write permission that
 * guards requests guards commenting, and the database policy additionally
 * requires the author to be the caller.
 */
export async function addComment(
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'requests.write')) {
    return { status: 'error', errors: { _form: ['forbidden'] } };
  }

  const requestId = String(formData.get('request_id') ?? '');
  const locale = String(formData.get('locale') ?? 'ar');
  const parsed = commentSchema.safeParse(String(formData.get('body') ?? ''));

  if (!parsed.success) {
    return { status: 'error', errors: { body: ['required'] } };
  }
  if (!requestId) {
    return { status: 'error', errors: { _form: ['forbidden'] } };
  }

  await repo.addComment(requestId, parsed.data);
  revalidatePath(`/${locale}/requests/${requestId}`);

  return { status: 'ok', errors: {} };
}
