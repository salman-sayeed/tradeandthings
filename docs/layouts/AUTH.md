# Auth pages layout and rules

Last updated: 2026-10-14. Read `CLAUDE.md`, `docs/SPEC.md` (sections 5, 6 and 11), `docs/layouts/CHECKOUT.md` and `docs/DESIGN-TOKENS.md` first. The owner's layout notes are the source; decisions made in discussion are merged in. Items not yet confirmed are in section 11.

Scope: Login, Register, Forgot password, Reset password, the "add your phone" step after Google signup, admin two-factor, and the System Admin "release phone" tool. All use **Supabase Auth**; nothing is built by hand.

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
| Email service | **Brevo free plan** (300 emails/day), sender `no-reply@tradeandthings.com`. A shop-only Gmail with an app password is the temporary backup. Switching is only a Supabase SMTP setting. Upgrading Brevo later is allowed but is not needed now |
| Admin 2FA | Authenticator-app code (TOTP), required for System Admin and Admin |
| Phone squatting | Handled by the System Admin "release phone" tool at launch (section 9) |

## 2. Code structure

```
src/features/auth/
  components/
    AuthCard.tsx          presentational: icon, title, subtitle, children (the main card)
    AuthFormCard.tsx      the mini card with a title around the form
    LoginForm.tsx  RegisterForm.tsx  ForgotPasswordForm.tsx  ResetPasswordForm.tsx
    CompletePhoneForm.tsx  TwoFactorForm.tsx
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
src/app/(auth)/login/verify/page.tsx     admin 2FA code step
src/app/auth/callback/route.ts           Google and reset-link return
```

All auth pages are **dynamic and `noindex`**. They share one look (`AuthCard`). Components get typed props; all calls to Supabase live in `server/`.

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

Below the mini card: "or login with", the round Google button, then "Don't have an account? **Register**".

**Behavior:**
- The server decides: if the input contains `@` it is an email; otherwise it is normalised as a phone (`01XXXXXXXXX`, same rules as `CHECKOUT.md` section 4). For a phone, the server looks up the account's email (service role, server only) and signs in with email and password. Supabase phone login is **not** used (it needs paid SMS).
- **Every failure shows the same message:** "Incorrect login details". Never say whether the email or phone exists.
- **Remember me** on: long session (Supabase default). Off: the session cookie ends when the browser closes.
- After login, go to the `next` address if present, otherwise `/account`. **Only same-site paths** are accepted as `next` (must start with `/` and not `//`), to block open-redirect tricks. The cart is in the browser, so it survives login.
- A logged-in visitor who opens `/login` or `/register` is sent to `/account`.
- Admin and System Admin accounts continue to the 2FA step (section 8).
- Rate limit by IP and by identifier. After 3 failed attempts in a short time, require the Turnstile challenge.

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
- On success the user is **logged in immediately** and sent to `next` or `/account`. No verification email, no waiting screen.
- Email already used: "This email is already registered. Log in or reset your password."
- Phone already used: "This phone number is already used. If it is yours, contact us on WhatsApp." (link from `config/site.ts`). An admin can then free the number (section 9).
- New accounts always get the **Customer** role. Admin and System Admin accounts are never created here; a System Admin creates them.
- Profile data (name, phone) is saved in a `profiles` table with a **unique index on the normalised phone**; RLS lets a user read and update only their own row (but not their role).

### Forgot password (`/forgot-password`)
Same shared look. Icon (`KeyRound`), title "Forgot password?", sub text "Enter your email and we will send you a reset link", **Email** field, **Send reset link** button, "Back to login" link.
- **Email only** (no SMS).
- Always answers "If an account exists for this email, we have sent a reset link." Never reveals whether the email exists.
- Rate limit: 3 requests per hour per email and per IP, with Turnstile.
- If sending fails (for example Brevo's 300/day cap is reached): "Email service is busy. Please try again later."

### Reset password (`/reset-password`)
Reached from the link in the email, which goes through `/auth/callback`. Icon, title "Set a new password", **New password** and **Confirm new password** (both with eye buttons, 8 to 32 characters), **Update password** button.
- The link works for about 1 hour. An expired or used link shows "This link has expired" and a button to request a new one.
- On success: "Password updated", then go to login. Supabase signs other sessions out.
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

## 8. Admin two-factor (free)

- Uses Supabase's built-in TOTP (authenticator app). No SMS, no cost. Confirm it is available on the current Supabase plan when building.
- **First admin login:** after the password, the admin must enroll: a QR code to scan with Google Authenticator, Microsoft Authenticator or Authy, then enter the first 6-digit code. Admin screens stay locked until enrolled.
- **Every later login:** password, then `/login/verify` asks for the current 6-digit code.
- **Enforcement is server-side:** every `/admin` route, admin server action and admin database policy requires the session to be fully verified (assurance level 2). A password-only session is rejected, even if the request is sent directly.
- **Lost phone:** another System Admin resets that admin's 2FA. Each developer has their own System Admin account, so there is always a second one. Two System Admins each enroll their own device. If every System Admin is locked out, recovery goes through the Supabase dashboard.
- Role changes and 2FA resets are written to the audit log.

## 9. System Admin: release phone number tool

Phone is unique but not verified, so a number can be claimed by the wrong person.

- Screen: `/admin/users` (System Admin only). Search by phone, email or name. Result shows the account holding the number.
- Action **Release phone**: a confirm dialog asks for a reason (for example "Real owner verified by call"). On confirm the account's phone is cleared, the account is flagged `phone_required`, and that user is sent to `/complete-profile` at the next visit. The number is free for its real owner to register.
- The action runs through a database function (System Admin only) and writes the audit log (who, which account, which number, reason, time).
- Do not release a number until you have confirmed the real owner by calling or messaging that number.

## 10. Email setup and limits

- **Custom SMTP in Supabase** (Project Settings, Authentication, SMTP): Brevo, sender `no-reply@tradeandthings.com`. Supabase's built-in sender is limited to about 4 emails an hour and lands in spam, so it is not used.
- Before launch: `tradeandthings.com` added to Brevo with SPF, DKIM and DMARC records set at Name.com, SMTP activated by Brevo support, a test reset email received in Gmail and in another mailbox.
- Brevo's free plan is 300 emails a day, shared by password resets and order emails. Watch this in Brevo's dashboard. Upgrading Brevo is a later option, not part of launch.
- Customise the Supabase **reset password** email template in English with the shop name, a clear button and a line that the link expires in an hour. Keep the template text in the repo (`supabase/templates/`). The "confirm signup" template is unused.
- SMTP login and keys live only in the Supabase dashboard. Never in the repo or in chat.
- Set Supabase's auth email rate limit explicitly once custom SMTP is on.

## 11. Security summary and acceptance checks

**Always:** Zod on client and server; Turnstile on Register and Forgot password and after failed logins; rate limits; generic error messages; sessions in secure cookies through `@supabase/ssr`; passwords never logged or trimmed; `next` limited to same-site paths; service role key only on the server. If Supabase offers leaked-password protection on the current plan, turn it on.

**Acceptance:**
- [ ] Register logs the user in immediately; a duplicate email and a duplicate phone each give the right message.
- [ ] Login works with email and with phone; a wrong value and an unknown account give the same message.
- [ ] Remember me off ends the session when the browser closes.
- [ ] `next=https://evil.com` and `next=//evil.com` are ignored.
- [ ] Forgot password never reveals whether an email exists; the email arrives from `no-reply@tradeandthings.com`; an expired link shows the expired state.
- [ ] A new Google user is forced to add a phone; checkout also blocks without one.
- [ ] A Google sign-in with the email of an existing password account is refused, with the message in section 7.
- [ ] An admin cannot reach `/admin` with a password alone; enrollment, code entry and 2FA reset work.
- [ ] Release phone clears the number, forces re-entry and writes the audit log.
- [ ] Password length 8 and 32 pass; 7 and 33 fail, on the client and the server.
- [ ] Mobile single column, no horizontal scroll.

**Open items and assumptions:**
- [ ] Brevo domain verification and SMTP activation (owner, do early).
- [ ] Confirm the Supabase identity-linking rule in section 7 and that TOTP is included on the current plan.
- Assumption: "Remember me" is on by default.
- Assumption: no password strength meter at launch, only the length hint.
- Assumption: the registered user can order before ever using Account; account pages are only for history and saved addresses.
- Assumption: no social login other than Google.
