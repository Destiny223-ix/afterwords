import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError, rateLimit } from './security';
import { selectedBackend } from './backend';

export type RateResult = { allowed: boolean; retryAfter: number };
const unavailable = () => new AppError('Rate protection is temporarily unavailable. Please try again.', 503);

export function clientAddress(request: Request, env: NodeJS.ProcessEnv = process.env): string {
  let raw = '';
  if (env.VERCEL === '1' || env.VERCEL_ENV) raw = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || '';
  else if (env.NETLIFY === 'true' || env.CONTEXT) raw = request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for') || '';
  else if (env.AFTERWORDS_TRUST_PROXY === 'true' || env.NODE_ENV !== 'production') raw = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
  const value = raw.split(',')[0].trim().replace(/^\[|\]$/g, '');
  if (!value) return env.NODE_ENV === 'production' ? 'shared' : 'local';
  if (!isIP(value)) return env.NODE_ENV === 'production' ? 'shared' : 'local';
  if (value.toLowerCase().startsWith('::ffff:')) { const v4 = value.slice(7); if (isIP(v4) === 4) return v4; }
  return isIP(value) === 6 ? new URL(`http://[${value}]`).hostname.slice(1, -1).toLowerCase() : value;
}

export function bucketKey(address: string, secret: string, namespace = 'local'): string {
  return createHmac('sha256', secret).update(`${namespace}:${address}`).digest('hex');
}

export function distributedConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return !!(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.AFTERWORDS_RATE_LIMIT_SECRET && env.AFTERWORDS_RATE_LIMIT_SECRET.length >= 32);
}

let service: SupabaseClient | undefined;
let serviceUrl = '', serviceKey = '';
function operatorClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '', key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!service || serviceUrl !== url || serviceKey !== key) {
    serviceUrl = url; serviceKey = key;
    service = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(4000) }) } });
  }
  return service;
}

export async function enforceRateLimit(request: Request, action: string, maximum: number, windowMs = 60_000): Promise<RateResult> {
  const address = clientAddress(request);
  if (selectedBackend() !== 'supabase' || process.env.AFTERWORDS_RATE_LIMIT_STORE !== 'supabase') return rateLimit(request, action, maximum, windowMs, address);
  if (!distributedConfigured()) throw unavailable();
  const namespace = process.env.AFTERWORDS_RATE_LIMIT_NAMESPACE || process.env.VERCEL_ENV || process.env.CONTEXT || 'local';
  const bucket = bucketKey(address, process.env.AFTERWORDS_RATE_LIMIT_SECRET!, namespace);
  try {
    const { data, error } = await operatorClient().rpc('afterwords_rate_limit', { action_name: action, bucket_key: bucket });
    if (error || typeof data?.allowed !== 'boolean' || !Number.isInteger(data?.retry_after) || data.retry_after < 0) throw unavailable();
    return { allowed: data.allowed, retryAfter: data.retry_after };
  } catch { throw unavailable(); }
}
