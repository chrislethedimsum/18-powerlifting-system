// Username accounts are provisioned by an administrator with confirmed Auth
// addresses in this reserved domain. Student email accounts keep their address.
const USERNAME_DOMAIN = 'accounts.18powerlifting.invalid';

export function getLoginEmail(identifier: string): string | null {
  const value = identifier.trim().toLowerCase();
  if (!value) return null;
  if (value.includes('@')) return value;
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(value)) return null;
  return `${value}@${USERNAME_DOMAIN}`;
}
