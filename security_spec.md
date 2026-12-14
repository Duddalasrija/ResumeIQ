# ResumeIQ Firestore Security Specification

## 1. Data Invariants
1. **User Isolation**: Every document in `/users/{userId}`, `/reports/{reportId}`, `/jobMatches/{matchId}`, `/improvements/{improvementId}`, and `/resumeDrafts/{draftId}` belongs strictly to a single verified Firebase Auth user (`request.auth.token.email_verified == true`).
2. **Relational Ownership**: A `JobMatch` or `ResumeImprovement` document cannot be created unless its referenced `reportId` exists in `/reports/{reportId}` and is owned by the same `request.auth.uid`.
3. **Immutable Ownership & Creation Time**: `userId` (or `uid`) and `createdAt` are immutable once created and must equal `request.auth.uid` and `request.time` at creation.
4. **No Shadow Fields or Oversized Payloads**: Every write enforces `keys().hasAll(...)` + `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update, alongside explicit string length and numeric range bounds.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: Request without `request.auth` to `/reports/rep_1` -> `PERMISSION_DENIED`.
2. **Unverified email write**: Authenticated user with `email_verified: false` attempting `create` on `/users/uid_1` -> `PERMISSION_DENIED`.
3. **Cross-user report read**: User B (`uid_b`) attempting `get` on `/reports/rep_a` owned by User A -> `PERMISSION_DENIED`.
4. **Blanket list query**: User A querying `/reports` without `where('userId', '==', uid_a)` -> `PERMISSION_DENIED`.
5. **Identity spoofing on create**: User A creating `/reports/rep_fake` with `userId: 'uid_b'` -> `PERMISSION_DENIED`.
6. **Shadow field injection**: User A creating `/users/uid_a` with extra `isAdmin: true` field -> `PERMISSION_DENIED`.
7. **ID poisoning**: User A creating `/reports/../../etc/passwd` or >128 char doc ID -> `PERMISSION_DENIED`.
8. **Client timestamp forgery**: User A creating `/reports/rep_1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
9. **Orphaned JobMatch**: User A creating `/jobMatches/jm_1` pointing to nonexistent `reportId: 'missing_rep'` -> `PERMISSION_DENIED`.
10. **Cross-user JobMatch reference**: User B creating `/jobMatches/jm_2` referencing User A's `reportId` -> `PERMISSION_DENIED`.
11. **Immutable owner hijack on update**: User A updating `/resumeDrafts/drf_1` to change `userId` -> `PERMISSION_DENIED`.
12. **Out-of-bounds score injection**: User A creating `/reports/rep_bad` with `atsScore: 999` or negative `fileSize` -> `PERMISSION_DENIED`.
