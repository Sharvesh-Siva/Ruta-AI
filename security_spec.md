# Ruta AI Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{uid}` and its subcollections (`careerTrials`, `assessments`, `skills`, `evidence`, `roadmap`, `roadmapVersions`, `projects`, `interviews`, `jobMatches`) is readable and writable ONLY when `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == uid`.
2. **No Public Reads or Blanket Lists**: Unauthenticated users and other authenticated users cannot read, list, or mutate any user's records.
3. **Immutability of Evidence & Assessment Attempts**: Documents in `evidence` and `roadmapVersions` are immutable once created (`allow update: if false`). `assessments` preserve historical attempts and never overwrite prior records.
4. **No Fabricated Verification**: Client writes to `evidence` cannot set `sourceType == 'verified'` unless a genuine verified attestation token exists (blocked in client rules for MVP).
5. **Temporal Integrity**: `createdAt` is immutable on update and must equal `request.time` on create; `updatedAt` must equal `request.time` on create/update where present.
6. **Path & Payload Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` with max length 128; all strings and arrays enforce strict size limits to prevent resource exhaustion.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Unauthenticated client calls `get(/users/userA)`.
2. **Cross-User Profile Read**: `userB` calls `get(/users/userA)`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create(/users/userA)`.
4. **UID Spoofing on Create**: `userB` attempts `create(/users/userB)` with `uid: "userA"` in payload.
5. **Shadow Ghost Field on Profile**: `userA` sends `create(/users/userA)` with extra field `isAdmin: true`.
6. **Oversized ID Poisoning**: `userA` attempts `create(/users/userA/skills/${'a'.repeat(300)})`.
7. **Fabricated Verified Evidence**: `userA` attempts `create(/users/userA/evidence/ev1)` with `sourceType: "verified"`.
8. **Mutating Immutable Evidence**: `userA` attempts `update(/users/userA/evidence/ev1)` to inflate `score: 100`.
9. **Client Timestamp Forgery**: `userA` attempts `create(/users/userA/assessments/a1)` with a backdated `createdAt`.
10. **Immutable Owner Mutation**: `userA` attempts `update(/users/userA/projects/p1)` changing `uid` to `"userB"`.
11. **Oversized Submission String**: `userA` attempts `create(/users/userA/assessments/a2)` with `rawSubmission` exceeding 8,000 chars.
12. **Cross-User Subcollection List**: `userB` calls `list(/users/userA/evidence)`.
