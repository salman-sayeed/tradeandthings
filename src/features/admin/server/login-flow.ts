// Order of checks for the password step (docs/ADMIN.md section 2). No imports, so `npm test`
// runs it directly; login.ts passes in the real Supabase and Turnstile calls.

export type PasswordStepDeps = {
  isLocked: () => Promise<boolean>;
  turnstileOk: () => Promise<boolean>;
  /** Signs in with email and password; returns the user id, or null when wrong. */
  signIn: () => Promise<string | null>;
  isActiveAdmin: (userId: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  /** Counts toward the lockout of this email and IP, and writes the audit log. */
  recordFailure: () => Promise<void>;
};

export async function runPasswordStep(deps: PasswordStepDeps): Promise<"ok" | "failed"> {
  if (await deps.isLocked()) return "failed";
  // A failed bot check is NOT recorded: it says nothing about the password, and recording it
  // would let anyone lock a staff member out with 5 junk requests naming their email.
  if (!(await deps.turnstileOk())) return "failed";

  const userId = await deps.signIn();
  if (!userId) {
    await deps.recordFailure();
    return "failed";
  }
  if (!(await deps.isActiveAdmin(userId))) {
    await deps.signOut();
    await deps.recordFailure();
    return "failed";
  }
  return "ok";
}
