// The wording in docs/layouts/AUTH.md, in one place.
export const MSG = {
  loginFailed: "Incorrect login details",
  tooMany: "Too many attempts. Please wait 10 minutes and try again.",
  robot: "Please confirm you are not a robot, then try again.",
  generic: "Something went wrong. Please try again.",
  emailTaken: "This email is already registered. Log in or reset your password.",
  phoneTaken: "This phone number is already used. If it is yours, contact us on WhatsApp.",
  resetSent: "If an account exists for this email, we have sent a reset link.",
  emailBusy: "Email service is busy. Please try again later.",
  linkExpired: "This link has expired",
  passwordUpdated: "Password updated. Log in with your new password.",
  weakPassword: "That password is too weak or appears in known leaks. Choose another.",
  botCheckMissing: "This form is not available right now. Please try again later.",
  googleLinked: "This email is registered. Please log in with your email and password.",
  googleFailed: "Google sign-in did not work. Please try again.",
  phoneStep: "We need your phone number to confirm and deliver your orders.",
  samePassword: "Choose a password different from your current one.",
} as const;
