# AFTERWORDS — Stage 2 Supabase completion report

**Date:** 2026-12-21  
**Target:** AFTERWORDS, `ccckupqhftfgrqrtomzf`, `eu-west-1`  
**Status:** Schema, Auth staging configuration, RLS and private Storage are implemented and verified. SQLite remains active; there was no public deployment or data cutover.

## Applied and verified

- Seven versioned migrations were applied and confirmed in remote migration history: `202612210001` through `202612210007`.
- PostgreSQL 17.12: 27 public application tables, all with RLS enabled; 3 private tables after fixture cleanup (`user_roles`, `audit_events`, `invitation_tokens`). There are 64 public/Storage policies in total.
- Signup provisions a profile, preferences and member role; client metadata cannot set admin/demo privileges. Usernames are sanitized and collisions are resolved.
- Safe dashboard/feed RPCs redact anonymous identities, private collection references, recipient details, exact hangout venues/instructions and sealed capsule bodies. Direct base-table access is restricted separately from projections.
- Invited grants, reciprocal blocks, publication consent, chapter participation and dual approval, join-request capacity and suspended-account isolation are enforced. Invitation tokens are hashed at rest; raw tokens are returned only when generated, and direct invitation writes are restricted to the RPC.
- Private Storage bucket `afterwords-media`: 50 MB limit, explicit MIME allowlist, owner-only upload/update/delete, linked-resource read authorization and opaque `objects/<media-uuid>.<ext>` paths. Public-bucket URLs do not expose objects.
- Auth email is enabled; auto-confirmation and phone auth are off; JWT expiry is 3,600 seconds; refresh rotation is enabled with a 10-second reuse interval. The exact staging preview and localhost callback URLs are allowlisted. Custom SMTP and a production domain are not configured.

## Verification evidence

- Transactional RLS suite: **16 groups passed** before the final owner-returning check; an additional independent owner `INSERT RETURNING` test passed for chapters and hangouts. The saved SQL suite now includes that check as group 17; all synthetic fixtures roll back.
- Direct HTTP suite: **13 checks passed** — Auth password login, PostgREST dashboard/base-table access, anonymous projection, owner/guest isolation, private/public linked Storage, opaque paths, `206` ranges, `416` invalid ranges, `HEAD`, signed-URL expiry, unauthorized writes/role escalation/forged notifications, and hashed invitation preview/accept/revoke.
- Owner and guest HTTP fixtures were removed. Independent cleanup query confirmed: 0 Auth users, profiles, posts, letters, chapters, hangouts, media rows and Storage objects; temporary fixture table removed. Storage bytes were deleted through the Storage API, not direct SQL.
- SQLite rollback regression: `npm test` passed **20 tests, 0 failures**; `npx tsc --noEmit` passed. The prior production build passed; the local production preview remains running on port 3000.

## Files and rerun instructions

- Migrations: `supabase/migrations/202612210001_*.sql` through `202612210007_*.sql`.
- SQL RLS suite: `supabase/tests/20261221_rls_checks.sql` (run through the connected project SQL tool).
- HTTP suite: run `supabase/tests/20261221_http_setup.sql`, then `node supabase/tests/20261221_http_checks.mjs`; cleanup with `node supabase/tests/20261221_http_cleanup.mjs`, then `supabase/tests/20261221_http_cleanup.sql`.
- `supabase/README.md` documents the applied migrations and staging-only test workflow. `.env.local` contains only publishable Supabase configuration and keeps `AFTERWORDS_DATA_BACKEND=sqlite`; no service-role key is stored.

## Remaining Stage 3 work

- Add the Supabase application adapter, Auth cookie/PKCE/recovery flow and stable `/api/media/:id` proxy; preserve all 32 API actions and 6 GET resources, with SQLite as rollback.
- Import/recover data idempotently, preserve legacy IDs/URLs, and verify counts/checksums and media bytes. Current SQLite inventory remains 5 demo users, 6 demo posts, 3 demo hangouts and 3 demo requests; there were 0 real users/uploads at the Stage 1 checkpoint. Re-inventory before cutover.
- Run Supabase parity, browser, export/deletion and rollback tests. Configure production domain and custom SMTP only when authorized; no real email was sent. The project’s direct Auth password minimum is currently six; application validation remains eight and must stay enforced in the adapter.
