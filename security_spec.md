# Security Specification — Remix Studio («تدوینگر»)

## Data Invariants
1. **Default-Deny Baseline:** Every path not explicitly matched is denied (`read, write: if false`).
2. **Strict PII & Owner Isolation:** `users/{userId}` holds `email` and `photoURL`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or write their own profile.
3. **Master Gate Ownership:** Every project in `users/{userId}/projects/{projectId}` requires the parent `users/{userId}` document to exist and strictly belong to the verified owner.
4. **Immutable Ownership & Timestamps:** `uid`, `ownerId`, `projectId`, and `createdAt` can never change on update. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Query-Level Enforcement:** `allow list` on `users/{userId}/projects` strictly evaluates `resource.data.ownerId == request.auth.uid` so queries cannot delegate security to client code.
6. **Zero Shadow Fields & Bounded Strings:** All writes enforce exact key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and explicit string length limits plus ID regex guards (`^[a-zA-Z0-9_-]+$`).

## Dirty Dozen Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Unauthenticated `get` on `/users/alice`
2. Unauthenticated `create` on `/users/alice/projects/p1`
3. Unverified email user (`email_verified: false`) writing `/users/alice`
4. Cross-user read: Bob reading `/users/alice` (PII leak)
5. Cross-user project list: Bob querying `/users/alice/projects`
6. Cross-user write: Bob creating `/users/alice/projects/p1` with `ownerId: "bob"`
7. Shadow field injection on profile create: `{ uid: "alice", displayName: "A", isAdmin: true, createdAt, updatedAt }`
8. Role/owner spoofing on project update: changing `ownerId` from `"alice"` to `"bob"`
9. Immutable timestamp tamper: changing `createdAt` on project update
10. Client-forged timestamp: sending a future millisecond timestamp instead of `request.time`
11. ID poisoning: creating `/users/alice/projects/../../evil` or a 200-char project ID
12. Value poisoning: updating `name` to a 500-char string or setting `duration: -10` / `aspectRatio: "21:9"`

## Red Team Audit Summary
- **Identity Spoofing:** Blocked (`request.auth.uid == userId`, `ownerId == request.auth.uid`, immutable on update).
- **Email Spoofing:** Blocked (`request.auth.token.email_verified == true` required on all owner ops).
- **PII Blanket Read:** Blocked (no `isSignedIn()` blanket reads anywhere).
- **Query Trust:** Blocked (`allow list` checks `resource.data.ownerId == request.auth.uid`).
- **Shadow/Value Poisoning:** Blocked (`isValidUserProfile` / `isValidProject` wrap both `create` and `update` with `hasOnly`, `affectedKeys().hasOnly`, type, enum, and size checks).
- **Resource Poisoning:** Blocked (`isValidId` <= 128 chars, bounded strings, bounded numbers).
