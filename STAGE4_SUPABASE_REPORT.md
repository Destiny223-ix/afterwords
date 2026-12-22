# AFTERWORDS — Stage 4 launch-readiness report

**Date:** 2026-12-21 (Africa/Lagos)  
**Target:** AFTERWORDS staging, `ccckupqhftfgrqrtomzf`, `eu-west-1`  
**Decision at the time:** **Do not cut over yet.** SQLite remained active/default on port 3000; Supabase staging was isolated on port 3001. This is a historical snapshot. The later owner-approved permanent Supabase migration is recorded in `PRODUCTION_CUTOVER_REVIEW.md`; public deployment and real email remain unauthorized.

## Summary

Stage 3 was independently reviewed and extended. The compatibility surface is **34 POST actions** (32 original plus `forgot` and `reset`), six named GET resources and the default dashboard. The UI and API shapes were preserved. Staging migrations, Auth callbacks, security policies, publishing, invitations, hangouts, Memory Vault, export and cleanup were exercised. One real invitation defect was found and fixed; Auth error handling and UI refresh ordering were hardened. The remaining gates are operational configuration and a reviewed real-data transition, not known application/RLS failures.

## Verification completed

| Area | Evidence |
|---|---|
| Migrations | 15 remote migrations verified. Stage 4 migration `015` is `20261221214758`, name `afterwords_invitation_token_constraint`. The obsolete unique constraint on the always-empty public invitation token is gone; the empty-token check and private token-hash uniqueness remain. |
| Independent RLS/Storage SQL | 17 rollback-only groups passed (`b6566582-67c1-435a-aeb5-2326123d613f`). RLS is enabled on 27 public tables; earlier independent inventory found 64 policies, 33 non-internal triggers and 76 public/private functions. Fixtures rolled back. |
| Stage 4 HTTP | 18 groups passed across `confirm` (5), `recovery` (2), `domain` (10), `cleanup` (1). |
| Stage 4 Chromium | 6 groups passed: registration/provider-error UI, unconfirmed-login message, actual confirmation callback and cookie, generic forgot UI, actual recovery/reset UI, and new-password login/reload. |
| SQLite / importer regressions | `npm test`: **22 passed, 0 failed** (20 application/security tests plus 2 offline importer tests). SQLite integrity `ok`, FK violations 0. |
| Build / dependencies | `npm run build` and `npx tsc --noEmit` passed. `npm audit --omit=dev`: **0 vulnerabilities**. Full audit still reports a dev-only `tar` high advisory; the patched major requires Node ≥22, while this workspace runs Node 20.20.2. No incompatible forced upgrade. |
| Stage 3 historical parity | 12 Supabase application groups and 13 Chromium groups passed; the report is preserved as `STAGE3_SUPABASE_REPORT.md`. |

### Functional and security checks

- Registration input rejects malformed email/short password; unconfirmed accounts cannot log in (403). Synthetic token-hash confirmation establishes a real HTTP-only, SameSite=Lax session; replay is rejected. Logout clears cookies; password login survives reload.
- Password recovery token-hash callback opens the reset UI; password updates work; old password returns 401; new password works and survives reload. Anonymous reset is denied. Forgot-password returns identical generic success for known and unknown reserved addresses, including provider rate-limit conditions.
- Photo publishing enforces consent and audience transitions: private → invited → public. A real 1,128,375-byte MP4 publishes and streams correctly: exact bytes, MIME, `HEAD`, `206` ranges and `416` invalid ranges. Direct Storage access is authorized separately; the public bucket URL is denied.
- Private stories and private/anonymous letters stay private; invited stories/letters are visible only to selected recipients. Anonymous projection hides owner and legacy ID. Direct PostgREST/Storage IDOR attempts were denied.
- Invitations now support multiple simultaneous records. Two distinct private token hashes were created and one invitation revoked; recipient acceptance, wrong-recipient denial, contribution reveal/dual approval and public projection passed.
- Hangout joins, organizer-only request approval, private venue/instructions, approval-only chat and invited-hangout permission changes passed. A hidden invited hangout can return 404 rather than 403 to avoid disclosure; both are treated as denied.
- Memory Vault invited/private collections and sealed capsules passed; direct access to sealed `capsule_contents` was denied. Privileged profile/notification writes and non-admin moderation were denied. Account JSON/ZIP export includes actual media bytes; application deletion removed Auth, profile and Storage fixtures.

## Defects fixed in staging

1. **Multiple invitations were broken:** migration 005 masked raw public tokens but left `UNIQUE(token)` on the always-empty column. Only one invitation could exist. Migration 015 removed that obsolete constraint; private token hashes remain unique. Two concurrent invitation records were verified through HTTP.
2. **Auth error mapping:** invalid credentials now return 401, unconfirmed login 403, invalid email 400, and expired OTP 410. Forgot-password suppresses provider email/rate-limit responses so known/unknown addresses do not reveal account existence.
3. **UI state race:** logout/deletion and auth/demo actions now await dashboard refresh before closing the modal, preventing an immediate click from seeing stale authentication state.
4. **Importer safety:** cross-workspace parent references are excluded and reported; optional missing references are recorded; legacy anonymous letters and trusted-contact timestamps are preserved; media bytes are required for an apply; absent legacy consent blocks an apply unless explicitly reviewed; linked remote accounts/rows are checked for owner/content conflicts before import.

## Remaining launch blockers

1. **Email delivery and positive public registration:** custom SMTP host/port/user/sender/admin email are unset. The reserved `@test.invalid` public signup probe returned provider 400; later reserved `@test.invalid` and `@demo.invalid` signup attempts returned 429. No real email was authorized or sent. Public signup success and email delivery cannot be claimed; confirmation/recovery were verified using reserved SQL-seeded OTPs and real Auth callbacks. Configure/verify SMTP, sender/domain and templates only after explicit authorization.
2. **Production domain/redirects:** exact preview and local callback/recovery URLs are configured. The actual production origin, HTTPS domain and exact redirect allowlist are not supplied. Do not switch the active backend until these are approved and tested.
3. **Operational readiness:** confirm Supabase plan, backup/PITR capability, region acceptance for Nigerian data, retention and monitoring/alerting. Current application rate limits are in-process; configure a distributed limit/edge control before public scale. The connected project’s Auth/database/REST/Storage were healthy at the independent Stage 4 check.
4. **Real-data rehearsal:** current SQLite and staging both contain only 5 sample users/profiles, 6 posts, 3 hangouts and 3 requests; zero real users, media or letters. No service-role key or DB URL is stored, and no real import was applied. SQLite scrypt passwords and sessions cannot be copied into standard Supabase Auth; imported real users require secure recovery. Rehearse final real data only with explicit authorization and operator-only credentials.
5. **Rollback/retention:** keep SQLite data, uploads and backup for an approved window (recommend at least seven days). If Supabase receives real writes, freeze and export/reconcile them before rollback; never overwrite newer data with a stale SQLite snapshot. No dual-write or silent reconciliation.

## Safe transition checklist (not executed)

1. Obtain explicit approval for the production domain, Auth redirects, SMTP/sender/templates, region/plan/backups/retention and monitoring/rate-limit design. Do not send a real email without separate authorization.
2. Re-inventory SQLite and uploads immediately before cutover. Freeze SQLite writes and take a consistent backup including WAL state. Keep the existing baseline backup unchanged.
3. Run a reviewed dry-run: `node scripts/migrate-sqlite-to-supabase.mjs --include-real --emit-sql=supabase/import/final-preview.sql`. Review the private manifest, exclusions, missing references and consent flags. Resolve conflicts explicitly; never silently overwrite remote changes.
4. With operator-only `SUPABASE_DB_URL` and `SUPABASE_SERVICE_ROLE_KEY`, rehearse/apply only after approval: `--include-real --apply --confirm=IMPORT --copy-media`. Use `--confirm-legacy-media-consent` only after a human verifies the affected legacy media consent. Generate secure recovery links privately if approved; do not copy passwords or sessions.
5. Verify counts, checksums, foreign keys, owner/recipient mappings, invitation hashes, media bytes and legacy aliases (`story-1`, `hangout-1`). Verify anonymous/authorized/unauthorized access again after the final import.
6. Switch `AFTERWORDS_DATA_BACKEND` only after explicit cutover approval; then smoke-test Auth, publishing, media, invitations and rollback. Keep SQLite and the previous deployment available throughout the approved retention window.

## Preservation and cleanup

- SQLite baseline backup: `backups/afterwords-pre-migration-2026-12-21.tar.gz`, 56 files, 3,537,953 bytes, mode `0600`; SHA-256 `f5bfa774f3f2d87ae74b1e7a5675a8ca15bb894c32d3e0d3890efceb92b8718d`. It was not deleted or modified.
- Final independent SQL check: zero reserved Stage 4 Auth/profiles, zero Storage objects, and only 5 sample profiles, 6 posts, 3 hangouts and 3 requests. The separate reserved signup/browser probes also returned zero Auth fixtures.
- Staging previews: SQLite `3000`, Supabase `3001`; both are running from the latest successful build. The SQLite selector remains the default.

## Rerun references

- `supabase/tests/20261221_stage4.mjs`: `confirm`, `recovery`, `domain`, `cleanup`; seed `20261221_stage4_setup.sql` before confirmation and `20261221_stage4_recovery.sql` before recovery. `20261221_stage4_cleanup.sql` is the scoped fallback.
- `supabase/tests/20261221_stage4_browser.mjs`: `confirm` and `recovery`; uses the same reserved fixture and known OTPs. Screenshots: `supabase/tests/artifacts/stage4-confirmation.png` and `stage4-recovery.png`.
- `supabase/tests/20261221_rls_checks.sql`: independent rollback-only security suite.
- `scripts/migrate-sqlite-to-supabase.mjs` and `tests/importer.test.mjs`: guarded import and offline relationship/consent tests.

**Approval gate:** no production cutover is authorized by this report. Please approve a separate cutover only after the blockers above are resolved, or confirm that staging-only work should continue.
