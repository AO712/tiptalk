import { completeAuthRedirect } from "../auth-redirect";
import { getSupabase } from "@/lib/supabase/client";

jest.mock("@/lib/supabase/client", () => ({ getSupabase: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
});

test("completes a PKCE link with exchangeCodeForSession", async () => {
  const exchangeCodeForSession = jest.fn().mockResolvedValue({ error: null });
  (getSupabase as jest.Mock).mockReturnValue({
    auth: { exchangeCodeForSession },
  });

  await completeAuthRedirect("tiptalk://reset-password?code=abc-123");

  expect(exchangeCodeForSession).toHaveBeenCalledWith("abc-123");
});

test("refuses a link that only carries raw tokens", async () => {
  const exchangeCodeForSession = jest.fn();
  (getSupabase as jest.Mock).mockReturnValue({
    auth: { exchangeCodeForSession },
  });

  await expect(
    completeAuthRedirect(
      "tiptalk://reset-password#access_token=at-123&refresh_token=rt-456&type=recovery",
    ),
  ).rejects.toThrow(/invalid or has expired/i);

  expect(exchangeCodeForSession).not.toHaveBeenCalled();
});

test("throws the provider error sent back in the link", async () => {
  await expect(
    completeAuthRedirect(
      "tiptalk://reset-password?error=access_denied&error_description=Link%20expired",
    ),
  ).rejects.toThrow("Link expired");
});
