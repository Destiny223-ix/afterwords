export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.name = 'AppError'; this.status = status; }
}

export function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') !== 'cross-site';
  try {
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) return false;
    const strict = process.env.AFTERWORDS_STRICT_ORIGIN === 'true' || process.env.VERCEL_ENV === 'production' || process.env.CONTEXT === 'production';
    const configured = [process.env.AFTERWORDS_SITE_URL, ...(strict ? [] : [process.env.AFTERWORDS_STAGING_SITE_URL]), ...(process.env.AFTERWORDS_ALLOWED_ORIGINS || '').split(',')].filter(Boolean).map(value => { try { return new URL(value!.trim()).origin; } catch { return ''; } }).filter(Boolean);
    if (configured.includes(parsed.origin)) return true;
    if (strict) return false;
    const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const hosts = [request.headers.get('host'), forwarded, new URL(request.url).host].filter(Boolean);
    if (hosts.includes(parsed.host)) return true;
    const loopback = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
    return hosts.some(host => loopback(host!) && loopback(parsed.host) && (host!.split(':').pop() === parsed.host.split(':').pop()));
  } catch { return false; }
}

const limits = new Map<string, { count: number; until: number }>();
export function rateLimit(request: Request, action: string, maximum: number, windowMs = 60_000, address?: string): { allowed: boolean; retryAfter: number } {
  const ip = address || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'local';
  const key = `${action}:${ip}`;
  const now = Date.now();
  if (limits.size > 2000) { for (const [entry, value] of limits) if (value.until <= now) limits.delete(entry); while (limits.size > 2000) { const first = limits.keys().next().value; if (!first) break; limits.delete(first); } }
  const current = limits.get(key);
  if (!current || current.until <= now) { limits.set(key, { count: 1, until: now + windowMs }); return { allowed: true, retryAfter: 0 }; }
  if (current.count >= maximum) return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.until - now) / 1000)) };
  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}

export function safeError(error: unknown): { message: string; status: number } {
  if (error instanceof AppError) return { message: error.message, status: error.status };
  const message = error instanceof Error ? error.message : String(error || '');
  if (/SQLITE|constraint failed|no such|FOREIGN KEY|database|ENOENT|EACCES|EPERM|permission denied|\/home\/|token|JWT|supabase/i.test(message)) return { message: 'Something went wrong. Please try again.', status: 500 };
  return { message: message.slice(0, 200) || 'Something went wrong. Please try again.', status: 400 };
}

export function timestamp(value: unknown, endOfDay = false): number | null {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const text = value.trim();
  let normalized = text;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) normalized = `${text}T${endOfDay ? '23:59:59' : '00:00:00'}+01:00`;
  else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(text)) normalized = `${text.replace(' ', 'T')}Z`;
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(text)) normalized = `${text}+01:00`;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isoTime(value: unknown, endOfDay = false): string | null {
  const parsed = timestamp(value, endOfDay);
  return parsed === null ? null : new Date(parsed).toISOString();
}

export function sensitiveLocation(value: unknown): boolean {
  const text = String(value || '');
  return /(?:-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,})|\b(?:lat(?:itude)?|lon(?:gitude)?)\s*[:=]\s*-?\d/i.test(text)
    || /\b\d{1,6}[A-Za-z]?\s+(?:[A-Za-z0-9.'-]+\s+){0,5}(?:street|st\.?|road|rd\.?|avenue|ave\.?|close|crescent|lane|drive|way|estate|boulevard|blvd)\b/i.test(text)
    || /\b(?:house|flat|apartment|apt|unit|plot)\s*(?:no\.?|number|#)?\s*\d+\b/i.test(text);
}

export function generalArea(value: unknown): string {
  const text = String(value || '').trim().slice(0, 100);
  if (sensitiveLocation(text)) throw new AppError('Use a general area only. Never share a home address or exact live location.');
  return text;
}

export function publicHangoutDescription(description: unknown, venue: unknown): string {
  const text = String(description || '').trim().slice(0, 5000);
  const exact = String(venue || '').trim();
  if (sensitiveLocation(text) || (exact.length >= 4 && text.toLowerCase().includes(exact.toLowerCase()))) throw new AppError('Put exact venue details in the private venue field, not the public description.');
  return text;
}

export function assetUrl(value: unknown): string {
  const text = String(value || '').trim().slice(0, 500);
  if (!text || /^\/(?:images|videos|fonts)\//.test(text) || /^\/api\/media\/[A-Za-z0-9_-]+$/.test(text) || /^https?:\/\//i.test(text)) return text;
  throw new AppError('Use an uploaded file or a valid HTTPS image URL.');
}

export function settingsObject(value: unknown): Record<string, any> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, any>;
  if (typeof value === 'string') try { const parsed = JSON.parse(value); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed; } catch {}
  return {};
}

export function profileSettings(value: unknown): Record<string, any> {
  const settings = settingsObject(value);
  const result: Record<string, any> = {};
  if (['public', 'members', 'private'].includes(settings.profileVisibility)) result.profileVisibility = settings.profileVisibility;
  if (settings.sections && typeof settings.sections === 'object' && !Array.isArray(settings.sections)) {
    result.sections = {};
    for (const key of ['Stories', 'Collections', 'Letters', 'Saved', 'Contributions', 'Drafts']) if (typeof settings.sections[key] === 'boolean') result.sections[key] = settings.sections[key];
  }
  return result;
}
