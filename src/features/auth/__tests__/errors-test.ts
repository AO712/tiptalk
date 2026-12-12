import { authErrorMessage } from "../errors";

describe("authErrorMessage", () => {
  test("explains wrong credentials", () => {
    expect(
      authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" }),
    ).toBe("Email or password is incorrect.");
  });

  test("asks for confirmation when the email is unconfirmed", () => {
    expect(authErrorMessage({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe(
      "Confirm your email before signing in.",
    );
  });

  test("explains an existing account", () => {
    expect(
      authErrorMessage({ code: "user_already_exists", message: "User already registered" }),
    ).toBe("An account already exists for this email.");
  });

  test("explains a weak password", () => {
    expect(authErrorMessage({ code: "weak_password", message: "Password is too weak" })).toBe(
      "That password is too weak. Choose a longer one.",
    );
  });

  test("explains email rate limiting", () => {
    expect(
      authErrorMessage({
        code: "over_email_send_rate_limit",
        message: "Email rate limit exceeded",
      }),
    ).toBe("Too many emails sent. Try again in a few minutes.");
  });

  test("explains an expired reset link", () => {
    expect(
      authErrorMessage({ code: "otp_expired", message: "Email link is invalid or has expired" }),
    ).toBe("That link is invalid or has expired. Request a new one.");
  });

  test("asks for the email link when the reset session is missing", () => {
    expect(authErrorMessage({ message: "Auth session missing!" })).toBe(
      "Open the reset link from your email first.",
    );
  });

  test("treats a link opened on another device as expired", () => {
    expect(
      authErrorMessage({
        code: "pkce_code_verifier_not_found",
        message: "PKCE code verifier not found in storage",
      }),
    ).toBe("That link is invalid or has expired. Request a new one.");
  });

  test("explains an offline device", () => {
    expect(authErrorMessage(new TypeError("Network request failed"))).toBe(
      "You appear to be offline. Check your connection and try again.",
    );
  });

  test("falls back to neutral copy for unknown errors", () => {
    expect(authErrorMessage({ message: "boom" })).toBe("Something went wrong. Please try again.");
  });
});
