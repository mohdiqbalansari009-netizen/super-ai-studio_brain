# Security Specification — SUPER AI YOUTUBE Firestore Rules

## 1. Data Invariants
1. Every document in `projects`, `thumbnails`, `calendarItems`, `growthReports`, and `autopilotTasks` MUST contain an immutable `ownerId` matching `request.auth.uid`.
2. Users may ONLY read, create, update, or delete their own `/users/{userId}` document (`userId == request.auth.uid`), with `list` disabled on `/users` to prevent PII enumeration.
3. Users cannot self-assign premium plans: `/users/{userId}` creation requires `plan == 'free'` and updates cannot modify `plan`, `uid`, `email`, or `createdAt`.
4. All writes require verified authentication (`request.auth != null && request.auth.token.email_verified == true`).
5. Every string and array field enforces strict `.size()` upper bounds matching `firebase-blueprint.json`.
6. All `createdAt` and `updatedAt` timestamps must match server `request.time`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing**: Create `/projects/proj_1` with `ownerId: "victim_uid"` as `attacker_uid`.
2. **Shadow Field Injection**: Create `/users/{uid}` with extra ghost field `isAdmin: true`.
3. **Plan Privilege Escalation**: Create or update `/users/{uid}` setting `plan: "agency_preview"`.
4. **PII Cross-User Read**: `get` `/users/victim_uid` as `attacker_uid`.
5. **PII Collection Scraping**: `list` `/users` as any signed-in user.
6. **Unverified Email Write**: Create `/projects/proj_2` with `email_verified: false`.
7. **ID Poisoning**: Create `/projects/{150-char-invalid-id}` containing spaces or `$` characters.
8. **Timestamp Forgery**: Create `/calendarItems/cal_1` with client backdated `createdAt`.
9. **Immutable Field Tampering**: Update `/projects/proj_1` changing `ownerId` or `createdAt`.
10. **Value Poisoning (Denial of Wallet)**: Update `/autopilotTasks/task_1` with `title` exceeding 200 chars or boolean type mismatch.
11. **Array Overflow**: Create `/projects/proj_3` with 50 items in `tags` (limit 25).
12. **Cross-Tenant List Query**: `list` `/projects` without scoping `ownerId == request.auth.uid`.
