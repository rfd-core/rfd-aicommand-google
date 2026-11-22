/**
 * Phase 0 Payload-First Security TDD Specification for Red Feather Dynasty Command Hub.
 * Verifies single-operator lockdown (antownwilliams1978@gmail.com, email_verified == true)
 * across /agentRuns, /approvalDecisions, /telemetry, /agentTelemetry, and /admins.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  actor: {
    uid: string | null;
    email?: string;
    emailVerified?: boolean;
  };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedByPillar: string;
}

const AUTHORIZED_OPERATOR = {
  uid: 'operator_uid_01',
  email: 'antownwilliams1978@gmail.com',
  emailVerified: true,
};

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read/Create on AgentRun',
    operation: 'create',
    path: '/agentRuns/run_001',
    actor: { uid: null },
    payload: { agentName: 'sovereignConversionAgent', status: 'pending_approval' },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 1 / Request Authentication Gate',
  },
  {
    id: 2,
    name: 'Unverified Operator Email Spoof',
    operation: 'get',
    path: '/telemetry/evt_001',
    actor: {
      uid: 'spoof_uid',
      email: 'antownwilliams1978@gmail.com',
      emailVerified: false,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Email Verification Gate (email_verified == true)',
  },
  {
    id: 3,
    name: 'Unauthorized Verified Google User Access to AgentRuns & Telemetry',
    operation: 'list',
    path: '/agentRuns',
    actor: {
      uid: 'other_user_uid',
      email: 'other.operator@example.com',
      emailVerified: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Single-Operator Identity Gate (antownwilliams1978@gmail.com)',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/agentRuns/run_004',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      ownerId: 'different_uid',
      ownerEmail: 'antownwilliams1978@gmail.com',
      agentName: 'web3OpsAgent',
      mode: 'single',
      prompt: 'Verify USDC rail',
      status: 'pending_approval',
      summary: 'Summary',
      output: { ok: true },
      firewallPassed: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 / Identity Integrity (ownerId == request.auth.uid)',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Create',
    operation: 'create',
    path: '/agentRuns/run_005',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      ownerId: AUTHORIZED_OPERATOR.uid,
      ownerEmail: AUTHORIZED_OPERATOR.email,
      agentName: 'web3OpsAgent',
      mode: 'single',
      prompt: 'Verify USDC rail',
      status: 'pending_approval',
      summary: 'Summary',
      output: { ok: true },
      firewallPassed: true,
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 / Strict Keys (hasOnly)',
  },
  {
    id: 6,
    name: 'Client-Forged Timestamp on Telemetry',
    operation: 'create',
    path: '/telemetry/evt_006',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      operatorId: AUTHORIZED_OPERATOR.uid,
      operatorEmail: AUTHORIZED_OPERATOR.email,
      agentId: 'rfd.worker.web3_ops',
      nodeName: 'RFD-WEB3-NODE-01',
      model: 'gemini-4-hydrogen',
      durationMs: 420,
      promptTokens: 150,
      completionTokens: 200,
      totalTokens: 350,
      success: true,
      firewallPassed: true,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Temporal Integrity (createdAt == request.time)',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    operation: 'create',
    path: '/agentRuns/bad$id..injection',
    actor: AUTHORIZED_OPERATOR,
    payload: { ownerId: AUTHORIZED_OPERATOR.uid },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 3 / Path Variable Hardening (isValidId)',
  },
  {
    id: 8,
    name: 'Oversized Prompt Denial-of-Wallet',
    operation: 'create',
    path: '/agentRuns/run_008',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      ownerId: AUTHORIZED_OPERATOR.uid,
      ownerEmail: AUTHORIZED_OPERATOR.email,
      agentName: 'mediaBroadcastAgent',
      mode: 'single',
      prompt: 'x'.repeat(2500),
      status: 'pending_approval',
      summary: 'Summary',
      output: { ok: true },
      firewallPassed: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 & 3 / Boundary Limits (prompt.size() <= 2000)',
  },
  {
    id: 9,
    name: 'Unbounded Pipeline Steps Array',
    operation: 'create',
    path: '/agentRuns/run_009',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      ownerId: AUTHORIZED_OPERATOR.uid,
      ownerEmail: AUTHORIZED_OPERATOR.email,
      agentName: 'revenuePipeline',
      mode: 'pipeline',
      prompt: 'Run chain',
      status: 'pending_approval',
      summary: 'Summary',
      output: { ok: true },
      steps: Array.from({ length: 12 }, (_, idx) => ({ step: idx })),
      firewallPassed: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 5 / Total Array Guarding (steps.size() <= 10)',
  },
  {
    id: 10,
    name: 'Immutable Field Tampering on AgentRun Update',
    operation: 'update',
    path: '/agentRuns/run_existing_01',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      status: 'approved',
      output: { tampered: true },
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 / Action-Based affectedKeys().hasOnly()',
  },
  {
    id: 11,
    name: 'Orphaned Approval Decision Without Parent Run',
    operation: 'create',
    path: '/approvalDecisions/dec_orphan',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      runId: 'nonexistent_run_999',
      operatorId: AUTHORIZED_OPERATOR.uid,
      operatorEmail: AUTHORIZED_OPERATOR.email,
      decision: 'approved',
      notes: 'Orphan test',
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 1 / Master Gate Parent Existence Check',
  },
  {
    id: 12,
    name: 'Telemetry Record Mutation Attempt',
    operation: 'update',
    path: '/telemetry/evt_001',
    actor: AUTHORIZED_OPERATOR,
    payload: {
      durationMs: 1,
      firewallPassed: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedByPillar: 'Append-Only Telemetry Integrity (allow update: if false)',
  },
];
