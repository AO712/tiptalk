/** A Member's public identity, derived from their Profile row. */
export type Member = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};

export type SignUpInput = {
  email: string;
  password: string;
  displayName: string;
};

export type SignUpResult = {
  /** True when Supabase sent a confirmation email instead of opening a session. */
  needsConfirmation: boolean;
};
