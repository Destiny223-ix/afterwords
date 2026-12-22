# AFTERWORDS — publish on Vercel for $0

**Date:** 2026-12-21 (Africa/Lagos)  
**Status:** Supabase is now the permanent backend; **nothing was deployed**. No Vercel project, Git repository/remote or hostname exists. No purchase, sender/provider, real recipient, email delivery or remote hosting/Auth settings change was authorized or performed.

## 1. What is ready

- The app defaults to Supabase, including when the backend environment variable is unset. SQLite remains available only through an explicit rollback override.
- The connected `AFTERWORDS` project (`ccckupqhftfgrqrtomzf`, Ireland `eu-west-1`) already contains all current data: 5 sample profiles, 6 posts, 3 hangouts and 3 approved requests. No real accounts, media/uploads, letters or capsules exist. Full record-content digests match SQLite; no re-import was needed.
- All 16 database migrations are applied, including 016 (distributed limiter). The service-role-only RPC was verified; anon access is denied. The database migration was explicitly authorized; it did not change hosting or Auth settings.
- `AFTERWORDS_EMAIL_ENABLED=false`. Public Supabase registration, password recovery, password updates and demo signup return 503 before provider calls. Existing confirmed accounts can still sign in. Public browsing works with email off; new public accounts and recovery do not.
- Vercel config is prepared: Next.js, `npm ci`, `npm run build`, Dublin (`dub1`) and Git auto-deployments disabled. Node is pinned to `22.x`.
- Verification: 30 isolated local tests, 12 hosted application groups, 17 rollback-only RLS/Storage groups and 7 Chromium groups passed. Node 22 production build/typecheck passed; production dependency audit found zero vulnerabilities.
- Sanitized source: [afterwords-source.zip](afterwords-source.zip). It excludes `.env.local`/secrets, `data/`, `backups/`, uploads, generated import SQL and browser artifacts. It is not included in itself.

## 2. Database and rollback preservation

| Check | Result |
|---|---|
| Project | `ACTIVE_HEALTHY`; Auth, database, REST and Storage healthy |
| Region / PostgreSQL | Ireland `eu-west-1`; PostgreSQL `17.12.0.010` (not West Africa) |
| Migrations | 001–016 applied; 016 hosted version `20261222003155` |
| RLS / Storage | 27 public RLS tables; 59 policies; private `afterwords-media` bucket; zero objects after cleanup |
| Data | 5 samples, 6 posts, 3 hangouts, 3 approved requests; zero real accounts/media/letters/capsules |
| Parity | Full portable field digests match for users, posts, hangouts and join requests |
| SQLite integrity | `ok`; zero foreign-key violations; logical data matches the baseline and cutover backups |

The baseline archive is unchanged: `backups/afterwords-pre-migration-2026-12-21.tar.gz`, SHA-256 `f5bfa774f3f2d87ae74b1e7a5675a8ca15bb894c32d3e0d3890efceb92b8718d`. The cutover archive is `backups/afterwords-supabase-cutover-2026-12-21.tar.gz`, 12,380 bytes, SHA-256 `ff6416304cf799a0bf1363047c47afc714d009876a94a66d277332b134f14985`. Keep both and `data/` for **at least seven days**.

An early test run reused a stale compiled build and changed the original SQLite main/WAL physical bytes. No logical records were lost: all 24 tables match the preserved backups by logical digest `e9a82e8806abeb5213d0675361c5b31940e46be6139b4ef94b72eaf6b65b4f46`. The test runner now always builds current source and verifies an isolated database/upload directory before tests. The original files were not manually overwritten or deleted.

## 3. Remaining $0 publishing steps

### A. Put the source in a private Git repository

1. Download and extract `afterwords-source.zip` locally. It includes `package-lock.json`, `vercel.json`, `.env.example` and `.gitignore`.
2. Create a **private repository under your personal GitHub account** (not an organization), for example `afterwords`. Vercel Hobby does not allow private organization repositories; GitHub Free supports personal private repositories.
3. Upload the extracted contents, not the ZIP itself, or run:

```bash
git init
git add .
git commit -m "Prepare AFTERWORDS for Vercel"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/afterwords.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. Do not commit `.env.local`, `data/`, `backups/`, uploads or generated import SQL. If a repository already exists, provide its URL instead of creating another. No repository was created here.

### B. Create a Vercel Hobby project — do not deploy yet

1. Open [Vercel → New Project](https://vercel.com/new), choose your personal Hobby account, and import the private personal repository. Hobby is for personal/non-commercial use only.
2. Use project name `afterwords` if available. Root: `./`; Framework: `Next.js`. `vercel.json` already specifies install, build, region and Git auto-deployments off.
3. **Do not click Deploy without explicit approval.** Vercel’s first deployment targets production and is public by default, even without `--prod`. If the import wizard requires Deploy to create the project, stop and approve that step explicitly.
4. Vercel supplies a free HTTPS `.vercel.app` address. Do not assume `afterwords.vercel.app`; copy the exact stable hostname Vercel shows under **Settings → Domains** after project/deployment creation. No domain purchase or website DNS change is needed.

### C. Confirm Supabase Free and the existing project

1. In Supabase, open the organization’s **Billing** page and confirm **Free**. The connector did not expose plan entitlement, so it was not assumed. Do not select Pro, PITR or a paid add-on.
2. Reuse the existing Ireland project; do not create another. Free includes 500 MB database, 1 GB Storage, 50k MAU and 5 GB egress; projects may pause after one inactive week. Free backups are not downloadable; arrange operator-managed database dumps and separate Storage object backups.
3. Migration 016 is already applied and verified. Do not reapply it or migrations 001–015.

### D. Set Vercel Production environment variables — approval required

Open **Project → Settings → Environment Variables**, select **Production**, and enter these only after approving remote configuration. Never paste secrets in Git, chat, browser code or the source ZIP.

| Name | Value / source |
|---|---|
| `AFTERWORDS_DATA_BACKEND` | `supabase` (also the default) |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://ccckupqhftfgrqrtomzf.supabase.co` (publishable) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Copy the publishable/anon key from Supabase **Project Settings → API Keys** |
| `AFTERWORDS_SITE_URL` | Exact stable Vercel HTTPS origin shown under **Settings → Domains**; no path or trailing slash |
| `AFTERWORDS_EMAIL_ENABLED` | `false` — keep real email disabled |
| `AFTERWORDS_RATE_LIMIT_STORE` | `supabase` — migration 016 is already applied |
| `AFTERWORDS_RATE_LIMIT_SECRET` | Generate locally with `openssl rand -hex 32`; stable across deployments, at least 32 characters |
| `AFTERWORDS_RATE_LIMIT_NAMESPACE` | `production` |
| `SUPABASE_SERVICE_ROLE_KEY` | Copy from Supabase **Project Settings → API Keys**; server-only secret |
| `AFTERWORDS_HEALTH_TOKEN` | Generate separately with `openssl rand -hex 32`; server-only secret |
| `AFTERWORDS_STRICT_ORIGIN` | `true` (also automatic on Vercel production) |
| `AFTERWORDS_ENABLE_HSTS` | Optional: `true` only after HTTPS is verified |

`SUPABASE_DB_URL` is only for operator/import tools, not browser code or Git. Do not configure SMTP or a paid email service. The remote Supabase Auth configuration remains unchanged; its default SMTP is team-only/2 per hour and is not a public email solution.

### E. Configure exact Supabase Auth redirects — approval required

Once Vercel assigns the exact origin, explicitly approve this remote change. In Supabase **Authentication → URL Configuration**:

1. Set **Site URL** to the exact Vercel HTTPS origin (no path).
2. Add these exact redirect allowlist entries, replacing the placeholder with Vercel’s actual hostname:

```text
https://YOUR-ACTUAL-VERCEL-DOMAIN/auth/callback
https://YOUR-ACTUAL-VERCEL-DOMAIN/auth/callback?recovery=1
```

No wildcards. Preserve preview/local entries if still needed. Keep email confirmation on and auto-confirm off; do not disable email Auth globally, because that can also block existing email/password logins. Do not configure SMTP or change email templates.

### F. Deploy manually only after explicit approval

1. After project creation, remote configuration and final deployment are approved, run from the linked checkout: `npx vercel login`, `npx vercel link` (select the existing project), then `npx vercel deploy --prod`. Do not run these before approval. `vercel link` may offer project creation if none exists.
2. Alternatively, if the dashboard offers **Deployments → Create Deployment**, select `main` or an exact commit SHA after approval. The checked-in `git.deploymentEnabled:false` disables automatic Git deployments; it does not replace explicit approval for a manual deployment.
3. After deployment, verify `/` and `/api/health`; `/api/platform` should report `backend: supabase`, 6 posts and 3 hangouts. With the protected token, check `/api/health?check=dependencies` using `Authorization: Bearer <token>` (never put the token in a URL).
4. Public browsing can work with email disabled. New public registration, recovery, password updates and Supabase demo signup remain unavailable. Existing confirmed accounts can sign in. If an owner/admin account is needed without email, approve a separate operator-only provisioning procedure; do not enable auto-confirm globally.

## 4. What still needs your approval

- Vercel project creation and a private personal Git repository URL or explicit creation permission.
- The exact Vercel HTTPS origin and remote Auth/hosting configuration once assigned.
- Production use of the existing Supabase region/plan, backup/monitoring responsibility and final manual deployment.
- No purchase, paid plan, real email or deployment is authorized by this guide.

## Official references

- [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Hobby terms](https://vercel.com/legal/terms), [Git import](https://vercel.com/docs/git), [Git auto-deploy setting](https://vercel.com/docs/project-configuration/git-configuration), [generated URLs](https://vercel.com/docs/deployments/generated-urls), [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [environment variables](https://vercel.com/docs/environment-variables).
- [Supabase pricing](https://supabase.com/pricing), [billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [backups](https://supabase.com/docs/guides/platform/backups), [production checklist](https://supabase.com/docs/guides/platform/going-into-prod), [SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp).
