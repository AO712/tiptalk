/**
 * Turn Supabase auth failures into copy a person can act on.
 * Never surface a raw provider message in the UI.
 */
type ErrorLike = {
  code?: string;
  message?: string;
};

export function authErrorMessage(error: unknown): string {
  const { code = "", message = "" } =
    typeof error === "object" && error !== null ? (error as ErrorLike) : {};

  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return "Email or password is incorrect.";
  }

  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return "Confirm your email before signing in.";
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    /already registered|already been registered/i.test(message)
  ) {
    return "An account already exists for this email.";
  }

  if (code === "weak_password" || /password.*(weak|too short|at least)/i.test(message)) {
    return "That password is too weak. Choose a longer one.";
  }

  if (code === "over_email_send_rate_limit" || /rate limit/i.test(message)) {
    return "Too many emails sent. Try again in a few minutes.";
  }

  if (
    code === "otp_expired" ||
    code === "pkce_code_verifier_not_found" ||
    /expired|invalid.*(token|link)/i.test(message)
  ) {
    return "That link is invalid or has expired. Request a new one.";
  }

  if (code === "session_not_found" || /auth session missing/i.test(message)) {
    return "Open the reset link from your email first.";
  }

  if (
    error instanceof TypeError ||
    /network request failed|fetch failed|network ?error|offline/i.test(message)
  ) {
    return "You appear to be offline. Check your connection and try again.";
  }

  return "Something went wrong. Please try again.";
}
