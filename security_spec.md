# Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` and must carry `ownerId == request.auth.uid`.
2. Unauthenticated users and unverified email accounts (`email_verified != true`) are denied all read/write access.
3. All document IDs (`userId`, `programId`, `pathwayId`, `taskId`, `docId`, `chatId`, `messageId`) must satisfy `^[a-zA-Z0-9_-]+$` and length `<= 128`.
4. Every string field enforces strict `.size()` upper bounds; every array (`nextSteps`) enforces `.size() <= 10`.
5. `createdAt` and `updatedAt` timestamps must match `request.time` on creation, and `updatedAt` must match `request.time` on updates; `ownerId` and `createdAt` are immutable after creation.
6. Messages under `/users/{userId}/chats/{chatId}/messages/{messageId}` require the parent `/users/{userId}/chats/{chatId}` document to exist and belong to `request.auth.uid`, and `chatId` in payload must match the path `{chatId}`.
7. `allow list` rules evaluate `resource.data.ownerId == request.auth.uid` without calling `get()` or `exists()`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get` on `/users/userA/shortlist/prog1`.
2. **Cross-Tenant List**: User B attempts `list` on `/users/userA/chats` without matching `ownerId`.
3. **Identity Spoofing on Create**: User A attempts `create` on `/users/userA/tasks/t1` with `ownerId: "userB"`.
4. **Shadow Field Injection**: User A attempts `create` on `/users/userA` with extra ghost field `isAdmin: true`.
5. **Update-Gap Bypass**: User A attempts `update` on `/users/userA/shortlist/prog1` changing `ownerId` or `createdAt`.
6. **Value Poisoning**: User A attempts `update` on `/users/userA/shortlist/prog1` setting `chancesScore: 999` (out of 0..100 range) or `chancesTier: "Guaranteed"`.
7. **ID Poisoning**: User A attempts `create` on `/users/userA/tasks/bad$id..with..dots` violating `^[a-zA-Z0-9_-]+$`.
8. **Resource Exhaustion String**: User A attempts `create` on `/users/userA/documents/doc1` with `content` exceeding `40000` characters.
9. **Unbounded Array Attack**: User A attempts `create` on `/users/userA/shortlist/prog1` with `nextSteps` containing 25 elements (`> 10`).
10. **Client Timestamp Forgery**: User A attempts `create` on `/users/userA/tasks/t2` with a backdated `createdAt` instead of `request.time`.
11. **Orphaned Chat Message**: User A attempts `create` on `/users/userA/chats/nonexistentChat/messages/m1` where parent chat does not exist.
12. **Unverified Email Write**: User A with `request.auth.token.email_verified == false` attempts `create` on `/users/userA`.
