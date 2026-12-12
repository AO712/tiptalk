export type SignInValues = {
  email: string;
  password: string;
};

export type SignUpValues = SignInValues & {
  displayName: string;
};

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): string | undefined {
  if (!email.trim()) return "Enter your email.";
  if (!EMAIL.test(email.trim())) return "Enter a valid email address.";
  return undefined;
}

export function validateSignIn(values: SignInValues): FieldErrors<SignInValues> {
  const errors: FieldErrors<SignInValues> = {};
  const email = emailError(values.email);

  if (email) errors.email = email;
  if (!values.password) errors.password = "Enter your password.";

  return errors;
}

export function validateSignUp(values: SignUpValues): FieldErrors<SignUpValues> {
  const errors: FieldErrors<SignUpValues> = {};
  const email = emailError(values.email);

  if (!values.displayName.trim()) errors.displayName = "Enter your display name.";
  if (email) errors.email = email;
  if (!values.password) errors.password = "Enter your password.";

  return errors;
}

export function validateEmail(email: string): string | undefined {
  return emailError(email);
}
