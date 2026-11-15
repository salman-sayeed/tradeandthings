/** What every auth form action returns (it redirects on success instead). */
export type AuthFormState = {
  /** General message at the top of the card. */
  error?: string;
  /** Per-field messages, shown next to the field. */
  fields?: Record<string, string>;
  /** Login: show the Turnstile challenge before the next try (after 3 failures). */
  needsTurnstile?: boolean;
  /** Success message that keeps the user on the page (forgot password). */
  done?: string;
  /** Reset password: the link is expired or used; offer a new one. */
  expired?: boolean;
};

/** The signed-in customer, for the navbar menu and the checkout prefill. */
/** phone is null until the customer adds one at /complete-profile (new Google user, or released by staff). */
export type CustomerSummary = { name: string; phone: string | null };
export type Customer = CustomerSummary & {
  userId: string;
  email: string;
  /** false for a Google-only login (no email/password identity): the profile offers Forgot password instead. */
  hasPassword: boolean;
};
/** A customer who has a phone: every account page and checkout (requireCustomer). */
export type PhonedCustomer = Customer & { phone: string };
