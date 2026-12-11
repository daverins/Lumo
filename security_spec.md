# Lumo Sponsor & Super Admin Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Unmatched paths (`/{document=**}`) deny all reads and writes.
2. **Verified Admin Gate**: Sponsor program creation, modification, deletion, and paused-draft listing require `request.auth != null`, `request.auth.token.email_verified == true`, and either the verified bootstrapped Super Admin email (`daverins@gmail.com`) or an active `/admins/{uid}` membership document.
3. **Zero Unverified Email Spoofing**: Email-based bootstrapped admin verification always mandates `request.auth.token.email_verified == true`.
4. **No Draft Leakage on Public List/Get**: Non-admin visitors can only read `sponsorPrograms` documents where `resource.data.active == true`. Public queries without `where('active', '==', true)` are rejected by rules.
5. **URL Protocol Safety**: `ctaUrl` must start with `https://` (`<= 300` chars), and `posterUrl` must match `^(https://|/api/sponsor-posters/|/src/assets/images/|/assets/).+` (`<= 500` chars). `javascript:`, `data:`, `vbscript:`, and raw base64 blobs are rejected.
6. **Immutable Ownership & Timestamps**: `id` and `createdAt` cannot change on update; `updatedByUid` must equal `request.auth.uid`; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Schema & Bounds**: Exact key allowlists (`hasAll` + `hasOnly` + `affectedKeys().hasOnly()`) reject shadow fields, and string `.size()` / `sortOrder` (`1..99`) bounds prevent document bloat.
8. **Privilege Escalation Prevention**: Non-bootstrapped users cannot create, update, or delete `/admins/{adminUid}` entries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `create` on `/sponsorPrograms/stem-01` -> **DENIED**
2. Signed-in non-admin user `create` on `/sponsorPrograms/stem-01` -> **DENIED**
3. Signed-in user spoofing `email == 'daverins@gmail.com'` with `email_verified == false` -> **DENIED**
4. Public `list` query on `/sponsorPrograms` without `active == true` filter (attempting to scrape paused drafts) -> **DENIED**
5. Public `get` on paused `/sponsorPrograms/draft-01` (`active: false`) -> **DENIED**
6. Admin `create` injecting XSS `ctaUrl: "javascript:alert(1)"` -> **DENIED**
7. Admin `create` embedding raw base64 `posterUrl: "data:image/png;base64,..."` -> **DENIED**
8. Admin `create` with oversized `programTitle` (`> 72` chars) or `schoolName` (`1` char) -> **DENIED**
9. Admin `create` with `id` mismatch (`data.id != programId`) or poisoned >64-char document ID -> **DENIED**
10. Admin `update` attempting shadow field injection (`{ isFeaturedOverride: true }`) -> **DENIED**
11. Admin `update` tampering with immutable `createdAt` or `id`, or spoofing `updatedByUid` -> **DENIED**
12. Non-owner user attempting self-promotion `create` on `/admins/{uid}` -> **DENIED**
