/**
 * Shared form state. It lives outside the "use server" module on purpose: a
 * server action file may only export async functions, so a plain object
 * exported from there arrives as `undefined` on the client.
 */
export type FormState = {
  status: 'idle' | 'error';
  errors: Record<string, string[]>;
};

export const emptyFormState: FormState = { status: 'idle', errors: {} };

export type CommentFormState = {
  status: 'idle' | 'ok' | 'error';
  errors: Record<string, string[]>;
};

export const emptyCommentState: CommentFormState = { status: 'idle', errors: {} };

/** Result of a role change on the Users screen. */
export type RoleFormState = {
  status: 'idle' | 'ok' | 'error';
  errors: Record<string, string[]>;
  /** The role that was applied, when the change succeeded. */
  role?: 'manager' | 'employee' | 'viewer';
};

export const emptyRoleState: RoleFormState = { status: 'idle', errors: {} };
