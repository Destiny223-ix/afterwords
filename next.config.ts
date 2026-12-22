import type { NextConfig } from 'next';

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const connect = ["'self'", 'https://*.supabase.co'];
if (supabase) { try { const parsed = new URL(supabase); if (parsed.protocol === 'https:') connect.push(parsed.origin); } catch {} }
if (process.env.NODE_ENV !== 'production') connect.push('ws:', 'wss:');
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV !== 'production' ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:", "media-src 'self' blob: https:", "font-src 'self' data:", `connect-src ${connect.join(' ')}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'", ...(process.env.AFTERWORDS_FRAME_ANCESTORS === 'none' ? ["frame-ancestors 'none'"] : [])].join('; ');
const securityHeaders = [
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
  {key:'Permissions-Policy',value:'camera=(self), microphone=(self), geolocation=()'},
  {key:'X-DNS-Prefetch-Control',value:'off'},
  {key:'X-Permitted-Cross-Domain-Policies',value:'none'},
  {key:'Content-Security-Policy',value:csp},
  ...(process.env.AFTERWORDS_ENABLE_HSTS === 'true' ? [{key:'Strict-Transport-Security',value:'max-age=31536000'}] : []),
  ...(process.env.AFTERWORDS_FRAME_ANCESTORS === 'none' ? [{key:'X-Frame-Options',value:'DENY'}] : []),
];
const config: NextConfig = { serverExternalPackages: ['better-sqlite3'], poweredByHeader: false, async headers() { return [{source:'/:path*',headers:securityHeaders}]; }, experimental: { cpus: 1, optimizePackageImports: ['lucide-react'], serverActions: { bodySizeLimit: '50mb' } } };
export default config;
