export function emailDeliveryEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.AFTERWORDS_EMAIL_ENABLED === 'true';
}

export function emailActionMessage(action: string, env: NodeJS.ProcessEnv = process.env): string | null {
  if (emailDeliveryEnabled(env)) return null;
  if (action === 'register') return 'Registration is unavailable while email delivery is disabled.';
  if (action === 'forgot') return 'Password recovery is unavailable while email delivery is disabled.';
  if (action === 'reset') return 'Password updates are unavailable while email delivery is disabled.';
  if (action === 'demo') return 'Supabase demo workspaces are unavailable while email delivery is disabled. Use the local SQLite demo instead.';
  return null;
}
