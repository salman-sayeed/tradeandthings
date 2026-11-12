# Auth pages layout and rules

Last updated: 2026-11-12. Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6 and 11), `docs/layouts/CHECKOUT.md` and `docs/DESIGN-TOKENS.md` first. The owner's layout notes are the source; decisions made in discussion are merged in. Items not yet confirmed are in section 11.

> **In launch scope since Nov 12 (owner), built in three parts.** **Part A** (now): Login, Register, Logout, Forgot and Reset password, the navbar account menu, checkout prefill and `orders.user_id` (sections 1 to 5, 10, 11, without the Google button). **Part B:** Google login, `/complete-profile`, release phone (sections 6, 7, 9). **Part C:** `/account`, saved addresses, logged-in checkout (needs its layout). Build only the part a task names. Guest checkout stays exactly as it is: an account is never required to order, and guest orders are never shown in an account. Staff login and two-factor live in **`docs/ADMIN.md` section 2**.

Scope: customer Login, Register, Forgot password, Reset password, the "add your phone" step after Google signup, and the System Admin "release phone" tool. All use **Supabase Auth**; nothing is built by hand.

## 1. Decisions in one place

| Topic | Decision |
| --- | --- |
| Email verification | **None.** Register logs the user in straight away |
| Phone verification | **None** (SMS is not free). Phone is required and unique. Real check: COD orders are confirmed by a call |
| Google login | Yes, on Login and Register. After Google signup the phone is required (section 6) |
| Google and password accounts | **Never merged automatically** (section 7) |
| Password | 8 to 32 characters |
| Login identifier | Email **or** phone number |
| Emails sent | Password reset only (plus order emails, `CHECKOUT.md` section 9) |
| Email service | **Brevo free plan** (300 emails/day), sender `noreply@tradeandthings.com`. A shop-only Gmail with an app password is the temporary backup. Switching is only a Supabase SMTP setting. Upgrading Brevo later is allowed but is not needed now |
| Admin login and 2FA | Separate staff login at `/admin/login` with a required authenticator-app code (`ADMIN.md` section 2). Staff never sign in through `/login` |
| Account creation | **Public signup stays off** in Supabase. The register action creates the user on the server (service role, `email_confirm: true`) after all checks, then signs in. Nobody can sign up with the public key and skip the checks |
| Customer and staff | A login is either a customer (`profiles` row) or staff (`staff` row), never both: database triggers refuse the second one |
| Session | Own cookie name `sb-tt-customer` (`src/lib/supabase/customer.ts`), separate from the staff session. Refreshed in `src/proxy.ts` only on `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/*`, `/checkout` (and `/account` in part C) |
| Phone squatting | Handled by the System Admin "release phone" tool at launch (section 9) |

## 2. Code structure

```
src/features/auth/
  components/
    AuthCard.tsx          presentational: icon, title, subtitle, children (the main card)
    AuthFormCard.tsx      the mini card with a title around the form
    LoginForm.tsx  RegisterForm.tsx  ForgotPasswordForm.tsx  ResetPasswordForm.tsx
    CompletePhoneForm.tsx
    PasswordInput.tsx     input with lock icon and show/hide eye
    GoogleButton.tsx      round Google icon button
    AuthDivider.tsx       "or login with" / "or register with"
  server/
    login.ts              resolves email or phone, signs in
    register.ts           creates user + profile, applies checks
    resetPassword.ts      requests and completes a reset
    completePhone.ts
    releasePhone.ts       System Admin only
  schemas.ts              Zod: email, phone, password, register, login, reset (shared)
  README.md
src/app/(auth)/login/page.tsx            /login
src/app/(auth)/register/page.tsx         /register
src/app/(auth)/forgot-password/page.tsx
src/app/(auth)/reset-password/page.tsx
src/app/(auth)/complete-profile/page.tsx
src/app/auth/callback/route.ts           Google and reset-link return
(staff login and 2FA: src/app/admin/login/..., see docs/ADMIN.md)
```

All auth pages are **dynamic and `noindex`**. They share one look (`AuthCard`). Components get typed props; all calls to Supabase live in `server/`.

**As built in part A** (`src/features/auth/README.md`): `AuthField` (icon input), `SubmitButton`, `FormAlert`, `useAuthForm` added; `logout.ts`, `session.ts` (`getCustomer`), `limits.ts` added; `GoogleButton`, `AuthDivider`, `CompletePhoneForm`, `completePhone.ts`, `releasePhone.ts`, `/complete-profile` and `/auth/callback` wait for part B. The reset link opens `/reset-password` directly (section 5). The navbar reads the account from `GET /api/account/me` after load.

## 3. Shared layout

```
[ Home > Login ]                      (Register has no breadcrumb)

┌──────────────────────────────────┐
│            [ icon ]              │   main card
│   Login / Create New Account     │
│   (sub text)                     │
│ ┌──────────────────────────────┐ │
│ │ Login with credentials       │ │   mini card
│ │ [👤] fields ...              │ │
│ │ [ Button ]                   │ │
│ └──────────────────────────────┘ │
│          or login with           │
│           ( G )                  │   round Google button
│ Don't have an account? Register  │
└──────────────────────────────────┘
```

- Fields have a leading icon (lucide `User`, `Mail`, `Phone`, `Lock`) and a gray placeholder. Password fields have an eye button (`Eye` / `EyeOff`) with `aria-label` "Show password" / "Hide password".
- Browser autofill hints: `autocomplete="username"` on the login identifier, `current-password` on login, `new-password` on register and reset, `email`, `tel`, `name`. Phone fields use `inputmode="tel"`.
- The Google button has `aria-label="Continue with Google"`.
- Buttons show a spinner and lock while submitting. Errors appear next to the field, or at the top of the card for general ones.

## 4. Login (`/login`)

Breadcrumb **Home > Login**. Main card: icon, "Login". Mini card "Login with credentials":

1. **Email or phone number** (user icon). Placeholder "Email or phone number".
2. **Password** (lock icon, eye button).
3. Row: checkbox **Remember me**, and on the right **Forgot password?** (links to `/forgot-password`).
4. **Login** button.

Below the mini card: "or login with", the round Google button, then "Don't have an account? **Register**". (The divider and Google button come with part B; part A shows only the Register line.)

**Behavior:**
- The server decides: if the input contains `@` it is an email; otherwise it is normalised as a phone (`01XXXXXXXXX`, same rules as `CHECKOUT.md` section 4). For a phone, the server looks up the account's email (service role, server only) and signs in with email and password. Supabase phone login is **not** used (it needs paid SMS).
- **Every failure shows the same message:** "Incorrect login details". Never say whether the email or phone exists.
- **Remember me** on: long session (Supabase default). Off: the session cookie ends when the browser closes.
- After login, go to the `next` address if present, otherwise `/account` (**until part C: the home page `/`**). **Only same-site paths** are accepted as `next` (must start with `/` and not `//`), to block open-redirect tricks. The cart is in the browser, so it survives login.
- A logged-in visitor who opens `/login` or `/register` is sent to `/account` (until part C: `/`).
- Admin and System Admin accounts are **refused** here with the same generic message; staff log in at `/admin/login` (`ADMIN.md` section 2).
- Rate limit by IP and by identifier (`rate_limit_hits`, failed logins only, 10 minutes; limits in settings `auth.login_failures_per_identifier` (5) and `auth.login_failures_per_ip` (20)). Over the limit: "Too many attempts. Please wait 10 minutes and try again." After 3 failed attempts for the identifier or the IP, require the Turnstile challenge.

## 5. Register, Forgot password, Reset password

### Register (`/register`)
**No breadcrumb.** Main card: icon, "Create New Account", sub text "Register to get started". Mini card "Register a new account":

| Field | Rule |
| --- | --- |
| Full Name | 2 to 80 characters |
| Email | Valid format. Stored lower case |
| Phone Number | Normalised, pattern `01[3-9]\d{8}`. Unique |
| Password | 8 to 32 characters, with a hint under the field. Never trimmed |
| Confirm Password | Must match |

Under the button: "By registering you agree to our **Terms** and **Privacy Policy**" (links to `/terms`, `/privacy`, new tab). Then **Register Account** button. Below: "or register with", the round Google button, then "Already have an account? **Sign in**".

**Behavior:**
- Invisible Turnstile, honeypot field and rate limit per IP (as in `CHECKOUT.md` section 9).
- On success the user is **logged in immediately** and sent to `next` or `/account` (until part C: `/`). No verification email, no waiting screen.
- Email already used: "This email is already registered. Log in or reset your password."
- Phone already used: "This phone number is already used. If it is yours, contact us on WhatsApp." (link from `config/site.ts`). An admin can then free the number (section 9).
- New accounts always get the **Customer** role. Admin and System Admin accounts are never created here; a System Admin creates them.
- Profile data (name, phone) is saved in a `profiles` table with a **unique index on the normalised phone** (from part C: among active, not deleted, profiles); RLS lets a user read and update only their own row (name only from part C: phone changes are verified by staff and email cannot be changed, `ACCOUNT.md` section 5). There is no role column: a profile is always a customer, and staff roles live only in `staff_roles`.

### Forgot password (`/forgot-password`)
Same shared look. Icon (`KeyRound`), title "Forgot password?", sub text "Enter your email and we will send you a reset link", **Email** field, **Send reset link** button, "Back to login" link.
- **Email only** (no SMS).
- Always answers "If an account exists for this email, we have sent a reset link." Never reveals whether the email exists.
- Rate limit: 3 requests per hour per email and per IP, with Turnstile.
- A staff email gets the same answer but **no email is sent** (staff reset through a System Admin, `ADMIN.md` 4.12).
- If sending fails (for example Brevo's 300/day cap is reached): "Email service is busy. Please try again later."

### Reset password (`/reset-password`)
Reached from the link in the email: `/reset-password?token_hash=…&type=recovery` (the shared recovery template, section 10). The token is used **only when the form is submitted** (verify, then set the password, in one server action), never on page load, because mail scanners open links and would use up the one-time token (same as the staff link). `/auth/callback` is for Google in part B. Icon, title "Set a new password", **New password** and **Confirm new password** (both with eye buttons, 8 to 32 characters), **Update password** button.
- The link works for about 1 hour. An expired or used link shows "This link has expired" and a button to request a new one.
- On success: "Password updated", then go to login. The action signs out every session of the account (scope global), so the person logs in with the new password.
- A staff account's link is refused here with the expired message.
- A Google-only user who uses this flow is simply adding a password to their account (acceptable, because they own the email).

## 6. Google login and the phone step

- Supabase Google OAuth, free, no Firebase. Buttons on Login and Register.
- A first-time Google user gets a Customer account and a profile with **no phone**.
- **`/complete-profile`:** until the profile has a phone, every route except this page, logout and the site's public pages sends the user here. It shows one field, **Phone number**, with the same validation and uniqueness rule, and a **Save and continue** button. Text: "We need your phone number to confirm and deliver your orders."
- **Checkout also checks:** if a logged-in user has no phone, checkout sends them to `/complete-profile` first (safety net).
- A phone already used shows the squatting message from Register.

## 7. No automatic merging of Google and password accounts

Without email verification, an attacker could register a victim's email with a password they know, then the victim later signs in with Google using the same email and the two accounts merge, giving the attacker access.

**Rule:** a Google sign-in must never attach to an existing email/password account.
- If Google returns an email that already has a password account, sign the user out of that attempt and show: "This email is registered. Please log in with your email and password."
- **To verify when building:** check Supabase's current identity-linking behavior (dashboard setting and `auth.identities`). If it cannot be switched off, enforce the rule in `/auth/callback` by checking whether the user has more than one identity or whether a password account existed first. Test it with two accounts before launch.

## 8. Admin two-factor

**Moved to `docs/ADMIN.md` section 2** (Phase 1). Staff log in at `/admin/login`, never through this page.

## 9. System Admin: release phone number tool

Phone is unique but not verified, so a number can be claimed by the wrong person.

- Screen: `/admin/users` (System Admin only). Search by phone, email or name. Result shows the account holding the number.
- Action **Release phone**: a confirm dialog asks for a reason (for example "Real owner verified by call"). On confirm the account's phone is cleared, the account is flagged `phone_required`, and that user is sent to `/complete-profile` at the next visit. The number is free for its real owner to register.
- The action runs through a database function (System Admin only) and writes the audit log (who, which account, which number, reason, time).
- Do not release a number until you have confirmed the real owner by calling or messaging that number.

## 10. Email setup and limits

- **Custom SMTP in Supabase** (Project Settings, Authentication, SMTP): Brevo, sender `noreply@tradeandthings.com`. Supabase's built-in sender is limited to about 4 emails an hour and lands in spam, so it is not used.
- Before launch: `tradeandthings.com` added to Brevo with SPF, DKIM and DMARC records set at Name.com, SMTP activated by Brevo support, a test reset email received in Gmail and in another mailbox.
- Brevo's free plan is 300 emails a day, shared by password resets and order emails. Watch this in Brevo's dashboard. Upgrading Brevo is a later option, not part of launch.
- Customise the Supabase **reset password** email template in English with the shop name, a clear button and a line that the link expires in an hour. Keep the template text in the repo (`supabase/templates/`). The "confirm signup" template is unused.
- Supabase has **one** reset password template per project, shared by staff and customers. Its link is `{{ .RedirectTo }}?token_hash=…&type=recovery`; the redirect decides the page (staff: the admin's `/admin/login/set-password`, customers: the shop's `/reset-password`), so the wording is neutral (`templates/recovery.html`, subject "Set a new Trade & Things password").
- SMTP login and keys live only in the Supabase dashboard. Never in the repo or in chat.
- Set Supabase's auth email rate limit explicitly once custom SMTP is on.

## 11. Security summary and acceptance checks

**Always:** Zod on client and server; Turnstile on Register and Forgot password and after failed logins; rate limits; generic error messages; sessions in secure cookies through `@supabase/ssr` (own cookie name, section 1); passwords never logged or trimmed; `next` limited to same-site paths; service role key only on the server. If Supabase offers leaked-password protection on the current plan, turn it on.

**Acceptance:**
- [ ] Register logs the user in immediately; a duplicate email and a duplicate phone each give the right message.
- [ ] Login works with email and with phone; a wrong value and an unknown account give the same message.
- [ ] Remember me off ends the session when the browser closes.
- [ ] `next=https://evil.com` and `next=//evil.com` are ignored.
- [ ] Forgot password never reveals whether an email exists; the email arrives from `noreply@tradeandthings.com`; an expired link shows the expired state.
- [ ] A new Google user is forced to add a phone; checkout also blocks without one.
- [ ] A Google sign-in with the email of an existing password account is refused, with the message in section 7.
- [ ] An admin or System Admin account is refused at `/login` with the generic message (staff use `/admin/login`).
- [ ] Release phone clears the number, forces re-entry and writes the audit log.
- [ ] Password length 8 and 32 pass; 7 and 33 fail, on the client and the server.
- [ ] Mobile single column, no horizontal scroll.

**Open items and assumptions:**
- [ ] Brevo domain verification and SMTP activation (owner, do early).
- [ ] Confirm the Supabase identity-linking rule in section 7.
- Assumption: "Remember me" is on by default.
- Assumption: no password strength meter at launch, only the length hint.
- Assumption: the registered user can order before ever using Account; account pages are only for history and saved addresses.
- Assumption: no social login other than Google.
