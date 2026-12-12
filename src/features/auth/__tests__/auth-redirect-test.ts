import { parseAuthRedirect } from "../auth-redirect";

describe("parseAuthRedirect", () => {
  test("reads a PKCE code", () => {
    expect(parseAuthRedirect("tiptalk://reset-password?code=abc-123")).toEqual({
      code: "abc-123",
    });
  });

  test("ignores raw tokens in the link", () => {
    // Acting on these would let any link sign the app into another account.
    expect(
      parseAuthRedirect(
        "tiptalk://reset-password#access_token=at-123&refresh_token=rt-456&type=recovery",
      ),
    ).toEqual({});
  });

  test("surfaces an error sent back by the provider", () => {
    expect(
      parseAuthRedirect(
        "tiptalk://reset-password?error=access_denied&error_description=Link%20expired",
      ),
    ).toEqual({
      error: "access_denied",
      errorDescription: "Link expired",
    });
  });

  test("does not throw on a malformed percent escape", () => {
    expect(parseAuthRedirect("tiptalk://reset-password?code=%zz&type=%")).toEqual({
      code: "%zz",
    });
  });

  test("returns nothing for an unrelated URL", () => {
    expect(parseAuthRedirect("tiptalk://tips/123")).toEqual({});
  });
});
