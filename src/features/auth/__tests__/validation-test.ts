import { validateSignIn, validateSignUp } from "../validation";

describe("auth form validation", () => {
  test("requires an email and a password to sign in", () => {
    expect(validateSignIn({ email: "", password: "" })).toEqual({
      email: "Enter your email.",
      password: "Enter your password.",
    });
  });

  test("rejects a malformed email", () => {
    expect(validateSignIn({ email: "not-an-email", password: "secret123" })).toEqual({
      email: "Enter a valid email address.",
    });
  });

  test("requires a display name when signing up", () => {
    expect(
      validateSignUp({ displayName: "  ", email: "maya@example.com", password: "secret123" }),
    ).toEqual({ displayName: "Enter your display name." });
  });

  test("accepts a complete sign-up", () => {
    expect(
      validateSignUp({ displayName: "Maya", email: "maya@example.com", password: "secret123" }),
    ).toEqual({});
  });
});
