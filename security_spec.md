# Security Specification — SIPRES LQBS

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unlisted collection path is denied (`allow read, write: if false`).
2. **RBAC Integrity**: Only verified bootstrapped admin (`lampungquranicboardingschool@gmail.com` with `email_verified == true`) or a user in `/admins/{uid}` (or `/users/{uid}` with `role == 'super_admin'` managed strictly by Super Admin) holds `super_admin` privileges. Self-registration in `/users/{uid}` is locked to `role == 'siswa'` (except bootstrapped admin email).
3. **Email Spoofing Guard**: All checks on `request.auth.token.email` strictly verify `request.auth.token.email_verified == true`.
4. **Public Gallery Isolation**: Unauthenticated `list` on `/achievements` only permits documents where `resource.data.status == 'approved' && resource.data.isPublic == true`.
5. **PII Protection**: `/users/{userId}` restricts `get` to owner or staff (`super_admin`, `operator`). No blanket reads of `/users`.
6. **Student Ownership & Submission**: Students (`siswa`) can create achievements only with `submittedByUid == request.auth.uid` and `status` in `['draft', 'pending']`, and cannot self-approve (`approved`/`rejected`).
7. **Verification Gate**: Only `super_admin` or `operator` can change achievement status to `approved`, `rejected`, or `revision`, or toggle `isPublic`.
8. **Temporal Integrity**: `createdAt` and `updatedAt` are validated server-side via `request.time`.
9. **ID Hardening & Size Limits**: Document IDs match `^[a-zA-Z0-9_\\-]+$` and stay `<= 128` chars. Strings and arrays enforce explicit max lengths (`participantIds.size() <= 20`).

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Role Escalation**: Student registers `/users/{uid}` with `{ role: "super_admin" }` → `PERMISSION_DENIED`.
2. **Email Spoof**: Unverified account with `email: "lampungquranicboardingschool@gmail.com"`, `email_verified: false` calls admin write → `PERMISSION_DENIED`.
3. **Self-Approval Shortcut**: Student submits `/achievements/{id}` with `{ status: "approved", isPublic: true }` → `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Create achievement containing undocumented ghost field `{ isVerified: true }` → `PERMISSION_DENIED`.
5. **ID Poisoning**: Write to `/students/` with 500-char ID or invalid characters (`../bad`) → `PERMISSION_DENIED`.
6. **Unbounded Array Bomb**: Achievement with `participantIds` containing 50 items → `PERMISSION_DENIED`.
7. **Cross-User PII Read**: Signed-in student attempts `get` on another user's `/users/{otherUid}` → `PERMISSION_DENIED`.
8. **Blanket Unauthenticated Achievement Scrape**: Guest lists `/achievements` without `status == 'approved'` and `isPublic == true` → `PERMISSION_DENIED`.
9. **Status Tampering by Student**: Student updates an already `approved` achievement to alter `totalPoints` → `PERMISSION_DENIED`.
10. **Settings Hijack**: Non-admin modifies `/settings/points` multipliers → `PERMISSION_DENIED`.
11. **Value Poisoning**: Update `title` on achievement with boolean or 5000-char string → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Create achievement with `createdAt` set to past date instead of `request.time` → `PERMISSION_DENIED`.
