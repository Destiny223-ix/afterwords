# AFTERWORDS — Supabase operations

Target: `AFTERWORDS` (`ccckupqhftfgrqrtomzf`, `eu-west-1`, Ireland). **Supabase is the permanent application backend**; SQLite is rollback-only. No public deployment or remote hosting/Auth settings change was performed. The hosted project contains only the imported samples after synthetic test cleanup.

## Migrations

All 16 migrations are applied remotely. Do not reapply them. `schema.sql` is an unapplied historical reference, not the production migration.

- `202612210001_afterwords_core.sql`: schema, signup provisioning, demo isolation and content guards.
- `202612210002_afterwords_rls.sql`: least-privilege grants, RLS, consent and media-audience guards.
- `202612210003_afterwords_rpc.sql`: safe feed/dashboard projections and explicit consent operations.
- `202612210004_afterwords_storage.sql`: private `afterwords-media` bucket and linked-resource access.
- `202612210005_afterwords_security.sql`: invitation token hashing and suspended-account isolation.
- `202612210006_afterwords_rpc_fixes.sql`: invitation alias and suspended dashboard/grant fixes.
- `202612210007_afterwords_returning.sql`: owner visibility for chapter/hangout `INSERT RETURNING`.
- `202612210008_afterwords_adapter.sql`: dashboard/exports, media metadata, signup and API compatibility.
- `202612210009_afterwords_media_trigger.sql`: dynamic media-link trigger for different resource shapes.
- `202612210010_afterwords_actions.sql`: account export/deletion and explicit application actions.
- `202612210011_afterwords_aliases.sql`: authorization-aware legacy ID resolution and media aliases.
- `202612210012_afterwords_audience_trigger.sql`: audience-guard profile update fix.
- `202612210013_afterwords_uploads_grants.sql`: owner-only multipart paths and workspace-safe grants.
- `202612210014_afterwords_storage_path_guard.sql`: rejects malformed multipart paths before UUID casts.
- `202612210015_afterwords_invitation_token_constraint.sql`: removes the obsolete unique constraint on the always-empty public invitation token; private token hashes remain unique. Hosted name: `afterwords_invitation_token_constraint`.
- `202612210016_afterwords_rate_limits.sql`: service-role-only distributed application rate limits; hosted version `20261222003155`. It stores HMAC buckets, not raw IP addresses. RPC exists; service-role execute is granted and anon execute is denied.

## Configuration

- `AFTERWORDS_DATA_BACKEND=supabase` is the permanent default, including unset/empty values. `sqlite` is an explicit rollback override only.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are publishable. Do not store `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_DB_URL` in the workspace or browser.
- `AFTERWORDS_EMAIL_ENABLED=false`: registration, recovery, password updates and demo signup are blocked before provider calls; existing confirmed accounts can sign in. No sender/provider/recipient is authorized.
- Set `AFTERWORDS_SITE_URL` to the exact application origin. Current Auth callbacks allow preview/local URLs only; remote production Auth settings are unchanged.
- Auth email is enabled remotely; auto-confirmation and phone are off; JWT expiry is 3,600 seconds; refresh rotation is enabled with a 10-second reuse interval. The application requires at least eight password characters even though direct Auth’s default minimum is six.
- `npm run admin -- you@example.com` defaults to Supabase and requires operator-only `SUPABASE_DB_URL`. `--sqlite` is an explicit rollback-only mode.
- The hosted limiter migration is ready; the local preview uses `AFTERWORDS_RATE_LIMIT_STORE=memory`. Production needs `supabase`, a stable 32+ character HMAC secret and a server-only service-role key. Do not configure remote hosting settings without approval.

## Import and rollback

The current hosted data already matches SQLite: 5 samples, 6 posts, 3 hangouts and 3 approved requests; no real accounts, media/uploads, letters or capsules. Full portable record-content digests match. The include-real dry-run found no conflicts, exclusions, optional-reference warnings or consent issues; no import was reapplied.

Run `node scripts/migrate-sqlite-to-supabase.mjs --include-real --emit-sql=supabase/import/preview.sql` for a read-only dry run. Apply only after review with `--apply --confirm=IMPORT` and operator-only `SUPABASE_DB_URL`. Dynamic demo workspaces remain excluded. Sample accounts have reserved `.invalid` emails, empty passwords and unconfirmed email; they are not login accounts.

`--copy-media` requires apply confirmation and `SUPABASE_SERVICE_ROLE_KEY`; it checks local size and hashes existing objects before skipping. `--recovery-links` generates private links for real imported accounts without sending email. The importer excludes cross-workspace parent references, reports optional missing references and blocks unreviewed legacy media consent. Existing linked accounts/rows are checked for conflicts; no silent overwrite is attempted. SQLite scrypt passwords and sessions are not imported into standard Supabase Auth.

Keep SQLite data, uploads and backups for at least seven days. Freeze writes before rollback and reconcile/export any newer Supabase data; do not dual-write or overwrite newer data silently. The baseline and cutover archives are unchanged. An early stale-build test changed physical SQLite main/WAL bytes, but logical data remains identical to the backups and Supabase; the test runner now always builds current source and checks isolation. See [PRODUCTION_CUTOVER_REVIEW.md](../PRODUCTION_CUTOVER_REVIEW.md).

## Verification

- `npm test`: 30 local tests against an isolated temporary SQLite database; it rebuilds current source and checks rollback-file hashes before/after.
- `tests/20261221_rls_checks.sql`: transactional role/privilege assertions; 17 groups passed, all fixtures rolled back.
- `tests/20261221_application_setup.sql`: seeds three reserved synthetic accounts. Run `TEST_URL=http://127.0.0.1:3000 node supabase/tests/20261221_application.mjs`; 12 groups passed with email disabled. The suite deletes its accounts and Storage objects; `tests/20261221_application_cleanup.sql` is a fallback for known fixture IDs only.
- `tests/20261221_permanent_browser.mjs`: 7 Chromium groups against the permanent Supabase preview with email disabled. Seed only the owner fixture (or run the three-account setup), then run `TEST_URL=http://127.0.0.1:3000 node supabase/tests/20261221_permanent_browser.mjs`. It checks disabled controls, confirmed login, private story/media, hidden venue, mobile/export and account deletion.
- `tests/20261221_stage4_setup.sql`, `20261221_stage4_recovery.sql`, `20261221_stage4_cleanup.sql`: historical synthetic OTP fixtures. `20261221_stage4.mjs` and `20261221_stage4_browser.mjs` document confirmation/recovery behavior; they assume email-enabled application behavior and must not be run against the permanent email-disabled configuration without adapting expectations. No real email is sent.
- `node scripts/verify-sqlite-supabase-parity.mjs --sql` emits a read-only hosted digest query. Save the connector’s `parity` object as JSON, then run `node scripts/verify-sqlite-supabase-parity.mjs --remote=backups/afterwords-permanent-parity.json` to compare. The current result has zero differences.

The HTTP/browser tests read only the publishable URL/key from `.env.local`; they never require a service-role key. Do not run fixture setup on a project with real user traffic. No real email is sent by these tests.
