export function selectedBackend(env: NodeJS.ProcessEnv = process.env): string {
  return env.AFTERWORDS_DATA_BACKEND?.trim() || 'supabase';
}
