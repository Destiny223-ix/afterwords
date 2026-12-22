# AFTERWORDS — launch handoff

**Date:** 2026-12-21 (Africa/Lagos)  
**Status:** Supabase is the permanent backend; **public deployment is not authorized**. No Vercel project, Git repository/remote, hostname, purchase, email delivery or remote hosting/Auth settings change was performed. SQLite and backups are preserved for rollback for at least seven days. See [VERCEL_PUBLISH_GUIDE.md](VERCEL_PUBLISH_GUIDE.md) for exact publishing steps.

## 1. Selected $0 stack

| Component | Selection | Important limit |
|---|---|---|
| Web hosting | Vercel Hobby, personal/non-commercial | Free HTTPS `.vercel.app` address. No project or hostname exists yet. |
| Database, Auth and media | Existing Supabase project in Ireland | Free: 500 MB database, 1 GB Storage, 50k MAU, 5 GB egress; projects may pause after one inactive week. Confirm plan entitlement in Billing. |
| Email | Disabled | No sender domain/provider/recipient is authorized. Public registration, recovery, password updates and Supabase demo signup return 503; existing confirmed logins work. |
| Monitoring | UptimeRobot Free or equivalent | $0, 5-minute checks; configure a protected deep-health header and alert owner. No account was created. |

Vercel’s Hobby terms are personal/non-commercial only. Its terms also describe model-training rights and a Team opt-out; review that before publishing privacy-focused content. The connected Vercel account showed no project or account domain; this workspace has no Git remote. The sanitized [afterwords-source.zip](afterwords-source.zip) is supplied for upload to a private personal repository.

## 2. Owner decisions and remaining approvals

1. **Backend:** Supabase is permanent, explicitly approved. SQLite is rollback-only, never an automatic fallback or a dual-write target.
2. **Hosting/address:** Vercel Hobby and a free `.vercel.app` address were selected. This is not authorization to create a project or deploy. The exact HTTPS origin is unknown until Vercel assigns it.
3. **Email:** real sending remains disabled. No sender domain/provider/recipient or purchase is authorized. A reliable $0 public email path requires an already-owned/authorized domain with DNS control; a `.vercel.app` site address does not qualify. Resend Free requires a verified owned domain. Brevo’s no-domain option is not a reliable public substitute. Supabase’s built-in service is team-only (2/hour), not public signup/recovery.
4. **Region:** existing Supabase is `eu-west-1` (Ireland, not West Africa). The owner requested advice and has no strict residency requirement. Vercel Dublin (`dub1`) is configured for colocation; Cape Town is compute only, not a Supabase database region. No region change was made.
5. **Operations:** provide the private Git repository URL or explicit creation permission, approve the exact origin/remote configuration, name a monitoring/rollback owner, confirm the Supabase plan/backup arrangement and explicitly approve deployment.

## 3. Implemented and verified

- Supabase is the default; SQLite is lazy-loaded and explicitly selected only for rollback/tests. Optional `AFTERWORDS_SQLITE_PATH` isolates test databases and uploads.
- Migration 016 is applied and verified: service-role-only distributed PostgreSQL limiter, HMAC-hashed addresses, fixed action limits, expiry and fail-closed behavior. The local preview uses memory limits; production requires server-only credentials and a stable secret.
- Public `/api/health` and token-protected `/api/health?check=dependencies` are implemented. Deep checks cover database, Auth, Storage and distributed-rate-store readiness.
- Supabase media uses short-lived, authorization-checked signed redirects; multipart uploads use direct-to-Storage 3 MB parts to avoid Vercel’s 4.5 MB request limit.
- Branded Auth email templates are supplied but not applied remotely; no real email was sent. Security headers and exact-origin production enforcement are configured locally; HSTS/frame blocking remain opt-in.
- `npm run backup` creates a consistent snapshot including committed WAL data, verifies integrity/FKs, includes uploads, writes a private manifest and refuses overwrite.

**Verification:** 30 isolated local tests, 12 hosted application groups, 17 rollback-only RLS/Storage groups and 7 Chromium groups passed. Node 22 production build/typecheck passed; production dependency audit found zero vulnerabilities. Hosted tests covered confirmed login, private/invited content, permissions, media/ranges/multipart, hangout venue/chat, ZIP export and cleanup. Public registration/recovery/password updates/demo return 503 while email is disabled. No real email delivery was tested or authorized.

## 4. Hosting and permanent HTTPS

1. Upload the sanitized ZIP to a private personal Git repository, or provide an existing repository URL. Keep secrets, `data/`, `backups/` and generated import SQL out of Git.
2. After explicit approval, connect the repository to Vercel Hobby. Git auto-deployments remain disabled; approve a manual deployment separately.
3. Use Vercel’s free `.vercel.app` HTTPS address. Do not guess the hostname. Once assigned, approve the exact origin and configure `AFTERWORDS_SITE_URL` plus Supabase Auth Site URL and exact `/auth/callback` and `/auth/callback?recovery=1` allowlist entries. No wildcards.
4. Enable `AFTERWORDS_ENABLE_HSTS=true` only after HTTPS is verified. Keep frame blocking off for Arena previews; enable `AFTERWORDS_FRAME_ANCESTORS=none` only if the owner does not need iframe embedding in production.

## 5. Production environment and distributed protection

Set these in the hosting operator environment only after approval:

- `AFTERWORDS_DATA_BACKEND=supabase` (permanent default).
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable, not secrets).
- `AFTERWORDS_SITE_URL` (exact approved HTTPS origin); `AFTERWORDS_ALLOWED_ORIGINS` only for explicitly approved additional origins.
- `AFTERWORDS_STRICT_ORIGIN=true` (automatic on Vercel/Netlify production).
- `AFTERWORDS_RATE_LIMIT_STORE=supabase`, `AFTERWORDS_RATE_LIMIT_SECRET` (stable random value, at least 32 characters), and `AFTERWORDS_RATE_LIMIT_NAMESPACE=production`.
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; required for the distributed limiter).
- `AFTERWORDS_HEALTH_TOKEN` (random server-only token for deep monitoring).
- `AFTERWORDS_EMAIL_ENABLED=false` (keep email off).
- `SUPABASE_DB_URL` only in the operator/import environment; never in browser code or Git.

Migration 016 is already applied and verified. Do not reapply migrations 001–016. The local preview uses memory limits; production must configure the distributed limiter and protected health probe before traffic.

## 6. Registration and password-recovery email

1. Keep real email disabled. The application blocks Supabase registration, recovery, password updates and reserved demo signup before provider calls. Existing confirmed sign-ins remain available. SQLite registration/demo are rollback-only and do not send email.
2. No sender domain/provider/recipient is authorized. Supabase’s built-in service is team-only (2/hour), not a public email path. Brevo’s individual sender verification is not a dependable public substitute for free Gmail/Yahoo domains.
3. If an owned/delegated domain becomes available, approve a provider and sender separately. Resend Free is recommended; verify DNS (SPF/DKIM/DMARC as applicable) and configure Supabase SMTP only after explicit approval. Do not buy a domain without a separate budget/approval decision.
4. Keep email confirmation on and auto-confirm off. Apply supplied templates only after explicit approval; Supabase Free projects created on/after June 3, 2026 need custom SMTP or a Send Email hook to edit templates.

## 7. Monitoring, backups and rollback

- Configure UptimeRobot or equivalent to check `/api/health` publicly and `/api/health?check=dependencies` with `Authorization: Bearer <AFTERWORDS_HEALTH_TOKEN>`. Never put the token in a URL. Alert the owner on repeated 5xx, Auth/Storage failures, 429 spikes and quota warnings.
- The baseline archive remains unchanged: `backups/afterwords-pre-migration-2026-12-21.tar.gz`, SHA-256 `f5bfa774f3f2d87ae74b1e7a5675a8ca15bb894c32d3e0d3890efceb92b8718d`. The cutover archive is `backups/afterwords-supabase-cutover-2026-12-21.tar.gz`, SHA-256 `ff6416304cf799a0bf1363047c47afc714d009876a94a66d277332b134f14985`, integrity `ok`, zero FK violations.
- An early stale-build test changed SQLite main/WAL physical bytes, but all 24 tables still match the preserved backups logically (`e9a82e8806abeb5213d0675361c5b31940e46be6139b4ef94b72eaf6b65b4f46`). The test runner now always rebuilds current source and verifies isolation before running tests.
- Keep SQLite data/uploads and backups for at least seven days. Supabase Free backups are not downloadable; arrange operator-managed database dumps and separate Storage object backups. Database backups do not include Storage bytes.
- Rollback: freeze writes, export/reconcile any newer Supabase data, preserve the baseline, then select SQLite explicitly in a persistent environment. Do not dual-write or overwrite newer data silently. Vercel/Netlify filesystems are ephemeral; SQLite rollback cannot run there.

## 8. Final launch gate

Before public deployment: approve project/repository creation, exact HTTPS origin and remote configuration; confirm Supabase plan/backup/monitoring ownership; configure the production limiter and protected health check; review final data; and explicitly approve deployment. Public browsing can be published with email disabled, but new registration/recovery remains unavailable until a separately approved email path exists. No public launch is claimed here.

Official references: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Vercel terms](https://vercel.com/legal/terms), [Vercel regions](https://vercel.com/docs/regions), [Supabase pricing](https://supabase.com/pricing), [Supabase regions](https://supabase.com/docs/guides/platform/regions), [Supabase backups](https://supabase.com/docs/guides/platform/backups), [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Resend domains](https://resend.com/docs/dashboard/domains/introduction), [Brevo sender verification](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email), [UptimeRobot pricing](https://uptimerobot.com/pricing/).
