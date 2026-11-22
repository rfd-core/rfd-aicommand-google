# Red Feather Dynasty Command Hub — Hardened Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Single-Operator Zero-Trust Gate**: Every read (`get`, `list`) and write (`create`, `update`, `delete`) across `/agentRuns/{runId}`, `/agentRuns/{runId}/approvalDecisions/{decisionId}`, `/approvalDecisions/{decisionId}`, `/telemetry/{telemetryId}`, `/agentTelemetry/{telemetryId}`, and `/admins/{adminId}` is strictly restricted to:
   `request.auth != null && request.auth.token.email == 'antownwilliams1978@gmail.com' && request.auth.token.email_verified == true`.
2. **Global Default-Deny Safety Net**: `match /{document=**} { allow read, write: if false; }` is declared first so any undeclared path is unconditionally denied.
3. **Strict Schema & Key Containment**: Standalone validation helpers (`isValidAgentRun`, `isValidApprovalDecision`, `isValidTelemetryEvent`, `isValidAdminUser`) enforce `keys().hasAll(...)` and `keys().hasOnly(...)` on every create and update, eliminating shadow fields and value poisoning.
4. **Relational Master Gate**: Approval decisions in `/agentRuns/{runId}/approvalDecisions/{decisionId}` and `/approvalDecisions/{decisionId}` verify parent `/agentRuns/{runId}` existence via `exists(...)` after authentication and static validation.
5. **Immutable Audit & Telemetry Records**: `ownerId`/`operatorId`, `ownerEmail`/`operatorEmail`, and `createdAt` are immutable after creation. Approval decisions and telemetry records are append-only (`allow update: if false;`). AgentRun updates are strictly action-scoped via `incoming().diff(existing()).affectedKeys().hasOnly(['status', 'reviewNotes', 'updatedAt'])`.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
7. **Bounded Arrays & String Lengths**: `steps` (`<= 10`) and `firewallFlags` (`<= 20`) enforce strict size ceilings and element type checks; every string enforces explicit `size()` bounds.
8. **Path Variable Hardening & Cost-Safe List Queries**: Every single-document target validates `isValidId(...)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`). No `allow list` block invokes `get()` or `exists()`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Unauthenticated Read/Write**: Unauthenticated actor attempts `create` or `get` on `/agentRuns/run_001`.
2. **Unverified Operator Email Spoof**: Actor with `email: "antownwilliams1978@gmail.com"` and `email_verified: false` attempts `get`, `list`, or `create` on `/agentRuns/run_001` or `/telemetry/evt_001`.
3. **Unauthorized Verified Google User Read/Write**: Verified user `other@example.com` attempts `create`, `get`, or `list` on `/agentRuns/run_002`, `/approvalDecisions/dec_001`, or `/telemetry/evt_001`.
4. **Identity Spoofing on Create**: Authorized operator attempts to set `ownerId` to a mismatched UID (`"other_uid"`) or mismatched `ownerEmail`.
5. **Shadow Field Injection (Create)**: Authorized operator submits valid `AgentRun` fields plus undeclared ghost field `isVerified: true`.
6. **Client-Forged Timestamp**: Authorized operator passes a client-supplied `createdAt` not equal to `request.time`.
7. **Document ID Poisoning**: Authorized operator attempts to write `/agentRuns/bad$id..injection` or a 200-character document ID.
8. **Oversized Prompt Exhaustion**: Authorized operator submits a 2,500-character `prompt` exceeding `maxLength: 2000`.
9. **Unbounded Array Injection**: Authorized operator submits 12 elements in `steps` (`> 10`) or 25 elements in `firewallFlags` (`> 20`).
10. **Immutable Field Tampering (Update)**: Authorized operator attempts to mutate `output`, `prompt`, `ownerId`, or `createdAt` during an `AgentRun` approval update.
11. **Orphaned Approval Decision**: Authorized operator attempts to create `/approvalDecisions/dec_orphan` referencing a non-existent `runId`.
12. **Telemetry Tampering (Update)**: Authorized operator or attacker attempts `update` on `/telemetry/evt_001` or `/agentTelemetry/evt_001` (append-only ledger).
