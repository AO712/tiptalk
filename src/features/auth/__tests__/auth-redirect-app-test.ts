import { completeAuthRedirect } from "../auth-redirect";
import { getSupabase } from "@/lib/supabase/client";

jest.mock("@/lib/supabase/client", () => ({ getSupabase: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
});

test("completes an implicit recovery link with setSession", async () => {
  const setSession = jest.fn().mockResolvedValue({ error: null });
  const exchangeCodeForSession = jest.fn();
  (getSupabase as jest.Mock).mockReturnValue({
    auth: { setSession, exchangeCodeForSession },
  });

  await completeAuthRedirect(
    "tiptalk://reset-password#access_token=at-123&refresh_token=rt-456&type=recovery",
  );

  expect(setSession).toHaveBeenCalledWith({
    access_token: "at-123",
    refresh_token: "rt-456",
  });
  expect(exchangeCodeForSession).not.toHaveBeenCalled();
});

test("completes a PKCE link with exchangeCodeForSession", async () => {
  const setSession = jest.fn();
  const exchangeCodeForSession = jest.fn().mockResolvedValue({ error: null });
  (getSupabase as jest.Mock).mockReturnValue({
    auth: { setSession, exchangeCodeForSession },
  });

  await completeAuthRedirect("tiptalk://reset-password?code=abc-123");

  expect(exchangeCodeForSession).toHaveBeenCalledWith("abc-123");
  expect(setSession).not.toHaveBeenCalled();
});

test("throws the provider error sent back in the link", async () => {
  await expect(
    completeAuthRedirect(
      "tiptalk://reset-password?error=access_denied&error_description=Link%20expired",
    ),
  ).rejects.toThrow("Link expired");
});
