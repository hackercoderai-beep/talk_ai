export function isDeveloperEmail(
  email: string | null | undefined,
  allowedEmails = process.env.DEVELOPER_EMAILS
): boolean {
  if (!(email && allowedEmails)) {
    return false;
  }

  const normalizedEmail = email.trim().toLowerCase();
  return allowedEmails
    .split(",")
    .some(
      (allowedEmail) => allowedEmail.trim().toLowerCase() === normalizedEmail
    );
}