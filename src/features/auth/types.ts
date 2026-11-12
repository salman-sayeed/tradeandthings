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
export type CustomerSummary = { name: string; phone: string };
export type Customer = CustomerSummary & { userId: string; email: string };
