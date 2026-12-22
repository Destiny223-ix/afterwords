# AFTERWORDS — backend migration and production review

**Date:** 2026-12-21 (Africa/Lagos)  
**Decision:** **Supabase is now the permanent application backend. Public deployment is still not authorized.** The owner explicitly approved the database migration and preservation of SQLite for rollback; they did not approve a Vercel project, deployment, purchases, email, or remote hosting/Auth settings changes.

## 1. Current verified state

- The connected project is `AFTERWORDS` (`ccckupqhftfgrqrtomzf`, `eu-west-1`, Ireland), `ACTIVE_HEALTHY`; PostgreSQL `17.12.0.010`. Auth, database, REST and Storage were healthy. The project’s plan entitlement was not exposed by the connector; confirm **Free** in the dashboard before publishing.
- All 16 migrations are present remotely. Migration 016 (`202612210016_afterwords_rate_limits`, hosted version `20261222003155`) was applied under the database-migration approval and independently verified: service-role execute only, anon denied, private rate-limit table, and private Storage bucket.
- The local and hosted inventories are identical: 5 sample profiles, 6 posts, 3 hangouts and 3 approved requests. No real accounts, media/uploads, letters or capsules exist. Full portable record-content SHA-256 digests matched for all four populated tables. The include-real dry-run found no conflicts, exclusions, optional-reference warnings or consent issues. No re-import was needed or applied.
- The baseline archive remains unchanged: `backups/afterwords-pre-migration-2026-12-21.tar.gz`, SHA-256 `f5bfa774f3f2d87ae74b1e7a5675a8ca15bb894c32d3e0d3890efceb92b8718d`. The cutover archive is `backups/afterwords-supabase-cutover-2026-12-21.tar.gz`, 12,380 bytes, SHA-256 `ff6416304cf799a0bf1363047c47afc714d009876a94a66d277332b134f14985`, integrity `ok`, zero FK violations, uploads included. Keep both and `data/` for at least seven days.
- An early isolated-test run reused a stale compiled build and changed the original SQLite main/WAL physical bytes. No logical data was lost: all 24 SQLite tables exactly match the baseline and cutover backups by logical digest `e9a82e8806abeb5213d0675361c5b31940e46be6139b4ef94b72eaf6b65b4f46`; integrity is `ok` and foreign-key violations are zero. The test runner now always rebuilds current source and verifies a temporary database/upload directory before running tests; it also checks rollback-file hashes before/after. The original files were not manually overwritten or deleted.

## 2. Verification completed

| Area | Evidence |
|---|---|
| Local tests | 30 tests passed, including registration/login, private/invited stories, anonymous projection, media permissions, chapters, hangout approval/chat, letters/capsules, export/deletion, backup restoration, email guards and embedded PostgreSQL rate limits. The runner uses an isolated temporary SQLite database. |
| Hosted application | 12 groups passed: confirmed login, origin protection, private/invited content, hangout venue/chat, media and multipart, ZIP export, capsules, moderation guards, account deletion and email-disabled demo policy. |
| Hosted RLS/Storage | 17 rollback-only SQL groups passed; synthetic fixtures rolled back. |
| Chromium | 7 groups passed against the permanent Supabase preview: homepage inventory, email-disabled UI/API, confirmed login/reload, private story and media, hidden venue, mobile/export, logout and account deletion. |
| Build / dependencies | Node 22 production build and typecheck passed; production dependency audit found zero vulnerabilities. |
| Email | `AFTERWORDS_EMAIL_ENABLED=false`; public registration, recovery, password updates and demo signup return 503 before provider calls. No real email was sent. Existing confirmed logins work. |

## 3. Remaining publication gates

| Gate | Status / action |
|---|---|
| Public project and hostname | Vercel Hobby (personal/non-commercial) and a free `.vercel.app` address were selected. No Vercel project, Git repository/remote or hostname exists. Approve project creation and provide a private personal repository URL or explicit creation permission. |
| Remote hosting/Auth configuration | Not changed. After Vercel assigns the exact HTTPS origin, approve `AFTERWORDS_SITE_URL`, Supabase Site URL and exact `/auth/callback` and `/auth/callback?recovery=1` redirects. No wildcards. |
| Rate limiting and monitoring | Migration 016 is applied. Production still needs a server-only service-role key, stable random HMAC secret and `AFTERWORDS_RATE_LIMIT_STORE=supabase`; the local preview uses memory limits. Configure a protected health token and an alert owner. |
| Email / new accounts | Keep email off. Public registration and recovery remain unavailable; existing confirmed accounts can sign in. No sender domain/provider/recipient or purchase is authorized. |
| Backups and rollback | Keep SQLite and uploads for at least seven days. Supabase Free does not offer downloadable backups; arrange operator-managed database dumps and separate Storage object backups. Freeze writes and reconcile any newer Supabase data before rollback. |
| Deployment | Explicit owner approval is still required. No deployment was performed. |

## 4. Rollback procedure

1. Freeze new writes and record the incident time; do not dual-write.
2. Export/reconcile any post-cutover Supabase records and media; preserve an audit trail.
3. Select SQLite explicitly with `AFTERWORDS_DATA_BACKEND=sqlite` in a persistent environment; optionally set `AFTERWORDS_SQLITE_PATH` to a reviewed database path.
4. Verify the application, data, uploads and sessions. Do not overwrite newer data with a stale backup. Keep Supabase data and the SQLite baseline until the retention window ends.

See [VERCEL_PUBLISH_GUIDE.md](VERCEL_PUBLISH_GUIDE.md) for the exact $0 publishing steps and [supabase/README.md](supabase/README.md) for operations.
