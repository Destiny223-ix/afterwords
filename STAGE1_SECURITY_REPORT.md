# AFTERWORDS — Stage 1 security completion report

**Date:** 2026-12-21  
**Scope:** SQLite application hardening, authorization review and regression testing. No Supabase mutation or public deployment was performed in this stage.

## Completed fixes

- Private letters are owner-only, including due/scheduled letters with an empty recipient or a recipient email. Sharing requires explicit invited visibility and an existing member grant. Public anonymous letters omit sender and recipient identities.
- Hangout venue and organizer instructions are visible only to the organizer and approved participants. Invitation-only outings require an explicit grant; revoking that grant also revokes direct chat/venue access. Public titles/descriptions/areas reject obvious addresses, coordinates and exact venue duplication.
- Profile visibility, reciprocal blocks and demo-workspace isolation are enforced in feed, creator, story, collection, chapter, publication, media and follow access. Public profile projections omit email, role, settings, availability and distance; opt-in discovery is required for general area/interests.
- Anonymous posts preserve anonymity across partial edits and hide author, collection and publication identifiers from others. Private collection references are hidden from non-authorized viewers.
- Shared chapters require explicit accepted participation; unrevealed contributions stay private; edits, new contributions and revocation invalidate dual approvals. Public chapter projections omit owner and free-text partner identities. Invitation tokens are bearer links; email-only invitations require explicit token redemption when the recipient was not already known.
- Uploaded media is private by default regardless of a client-supplied visibility. Access derives from linked resources and grants; foreign ownership, reuse across conflicting audiences, invalid MIME signatures, and oversized/empty uploads are rejected. GET/HEAD and single-byte-range streaming are supported; private responses are not cached.
- Consent checks cover uploaded/public media and profile photographs. Partial edits preserve visibility, anonymity, publication and existing fields; drafts are not accidentally published.
- Exact-origin checks, action/upload rate limits, safe errors, private API headers and global security headers were added. Suspended sessions are denied; moderation is target-aware and cannot suspend administrators.
- UI controls for invited collections, capsules and hangouts now accept registered member emails/usernames. The hangout creation default is public; private letters remain private by default. The creator sample label is conditional. No visual redesign was made.
- Dependency overrides/updates resolved the production audit: Zod 4.6.7 and PostCSS 8.5.35; `npm audit --omit=dev` reports zero vulnerabilities.

## Verification

- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 15.5.31 production build).
- `npm test`: **20 tests passed, 0 failed**, including 11 security subtests and the original 8 baseline journeys. Tests use isolated accounts and delete them afterward.
- Chromium browser smoke: registration, private letter creation, anonymous-feed privacy, hangout venue masking, invited control, desktop/mobile layout and no page errors passed; no horizontal overflow at 390 px.
- SQLite integrity: `ok`; foreign-key violations: `0`. Post-test inventory: 5 demo users, 6 demo posts, 3 demo hangouts, 3 demo join requests; 0 real users, letters or media. The original demo content remains.
- Pre-change backup reverified: 56 files matched manifest SHA-256 values. Archive: `backups/afterwords-pre-migration-2026-12-21.tar.gz` (3,537,953 bytes, mode 0600). Archive SHA-256: `f5bfa774f3f2d87ae74b1e7a5675a8ca15bb894c32d3e0d3890efceb92b8718d`.

## Remaining scope

Supabase migrations, Auth configuration, RLS, Storage policies and direct PostgREST/Storage tests are Stage 2. Supabase application wiring, import/recovery, and final parity/rollback tests are Stage 3. SQLite remains the active backend and rollback path. The preview is local only; no public deployment occurred.
