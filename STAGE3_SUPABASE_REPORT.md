# AFTERWORDS — Stage 3 Supabase completion report

**Date:** 2026-12-21 (Africa/Lagos)  
**Target:** AFTERWORDS, `ccckupqhftfgrqrtomzf`, `eu-west-1`  
**Status:** Staging implementation and verification complete. SQLite remains the active preview/rollback backend; no public deployment or backend cutover occurred. This is the historical Stage 3 report; Stage 4 adds migration 015 and launch-readiness findings in `STAGE4_SUPABASE_REPORT.md`.

## Implemented

- Compatibility adapter for all 34 POST actions (32 original actions plus Supabase `forgot` and `reset`) and six named GET resources plus dashboard; Supabase is selected only with `AFTERWORDS_DATA_BACKEND=supabase`. SQLite remains intact and is the default.
- Supabase Auth with HTTP-only, SameSite=Lax cookies; PKCE/token callback, email confirmation state, forgot/reset UI and exact-origin redirects. SQLite sessions cannot authorize Supabase data. Logout and account deletion clear Supabase cookies.
- Stable `/api/media/:id` URL and legacy aliases; private Storage proxy, MIME/signature/size validation, `HEAD`, `206` ranges and `416` invalid ranges. Files over 6 MB use owner-authorized direct multipart upload with progress and retry; finalization validates parts before publishing the object. Uploads remain private until linked to an authorized resource with consent.
- Account JSON export and ZIP export with owned media bytes; account deletion removes owned domain data, Auth identity and Storage bytes. ZIP entries are validated by CRC and size in the integration suite.
- Admin CLI supports `--supabase` with an operator-only DB URL; default remains SQLite. No service-role key or DB URL is stored in the workspace.
- Import script defaults to samples-only/dry-run. It checks SQLite integrity and FKs, emits deterministic UUID/legacy mappings and a private counts/checksum manifest, and requires explicit `--apply --confirm=IMPORT`. Real accounts and media copy are explicit opt-ins. SQLite scrypt passwords and sessions are not imported.

## Applied migrations and data

- Remote migration history includes `202612210001` through `202612210014`. The latest migration hardens malformed multipart paths before UUID casts; an independent SQL check returned `false` for malformed owner/access paths.
- The samples import was rehearsed, reviewed and applied through two guarded transactions after fixing a profile-update trigger (`012`). The script itself was dry-run; its generated SQL and manifest are private (`0600`). The manual import preserved `story-1`, `hangout-1` and the other legacy aliases.
- Current remote inventory: **5 sample profiles/preferences, 6 posts, 3 hangouts and 3 approved join requests**. Other entity counts are zero, including media and letters. The source SQLite inventory is the same; integrity is `ok`, FK violations are zero, and there are zero real users/uploads.
- Sample accounts use reserved `.invalid` email addresses, empty passwords and unconfirmed email; they are not intended for login. Dynamic demo workspaces are separate and excluded from import.

## Verification

- SQLite rollback: `npm test` passed **20 tests, 0 failures** after the latest changes.
- Supabase application/API: **12 groups passed** — anonymous dashboard/aliases; cookie login and origin protection; post visibility and interactions; private/invited letter privacy; approval-only hangout venue/chat; collections/profile/publications; chapter invitations/dual approval; private media/ranges/conflicts; multipart upload/finalization; ZIP export including CRC-checked media; sealed capsules, follows, reports, moderation guards and cancellation; account deletion/demo isolation.
- Direct database/Storage: Stage 2 verified **17 SQL groups** and **13 HTTP checks**; the latest multipart path guard was independently checked. The 6 MB+ multipart upload exercised three parts and 50 MB limits are enforced in code.
- Chromium: desktop and 390px mobile parity on SQLite and Supabase; real Supabase login/reload/logout, demo cookie isolation, private stories, organizer venue, anonymous hiding/isolation, download and UI account deletion. No page errors or horizontal overflow; screenshots are saved under `supabase/tests/artifacts/`.
- `npx tsc --noEmit` and `npm run build` passed. `npm audit --omit=dev` found **zero production vulnerabilities**. Full audit still reports a dev-only `tar` high advisory; the patched major requires Node ≥22, while this workspace uses Node 20.20.2. No incompatible forced upgrade was made.
- Independent cleanup confirmed zero earlier HTTP demo fixtures, application/browser Auth fixtures, domain fixture posts/hangouts and Storage objects after account deletion. The sample inventory remains intact.

## Operations and launch gates

1. Keep SQLite active until an explicit cutover decision. The production preview is on port 3000; the Supabase staging process is on port 3001. Both were restarted from the latest successful build.
2. Before public launch: approve production domain and exact Auth redirects, configure/verify custom SMTP and sender domain, confirm region/plan/backups/retention and distributed rate-limit/monitoring configuration. No real email was sent.
3. Re-inventory immediately before cutover. Freeze SQLite writes, take a consistent backup, import the final delta, verify counts/checksums/FKs and media bytes, then switch the flag. Do not dual-write or silently reconcile.
4. Keep the SQLite backup, data and uploads for the agreed rollback window (recommended at least seven days). If Supabase has received real writes, freeze and export/reconcile them before rollback; never overwrite newer data with a stale SQLite snapshot.
5. The baseline backup is `backups/afterwords-pre-migration-2026-12-21.tar.gz` (56 files, verified, mode `0600`). The import manifest is `backups/afterwords-import-manifest.json`; generated SQL is `supabase/import/20261221_samples.sql`. Both are mode `0600` and ignored by Git.

## Rerun / files

- `supabase/README.md`: migrations, configuration, import, rollback and fixture instructions.
- `supabase/tests/20261221_application.mjs`: application parity; seed `20261221_application_setup.sql` first, then run against the Supabase staging process.
- `supabase/tests/20261221_browser.mjs`: Chromium parity against SQLite `3000` and Supabase `3001`; seed the synthetic owner first.
- `scripts/migrate-sqlite-to-supabase.mjs`: dry-run by default; `--apply --confirm=IMPORT` is required for writes.
- `lib/supabase/`: cookie client, adapter, archive and storage helpers; `middleware.ts`; `app/auth/callback/route.ts`; `app/api/platform/route.ts`; `app/api/media/[id]/route.ts`.
