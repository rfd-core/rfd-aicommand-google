import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  GitBranch,
  Loader2,
  Lock,
  LogOut,
  Play,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  onAuthStateChanged,
  OperationType,
  signInWithGoogle,
  signOutOperator,
  User,
} from '../lib/firebase';
import { AgentPerformanceDashboard } from './AgentPerformanceDashboard';
import { AgentRegistryPanel } from './AgentRegistryPanel';

interface AgentMeta {
  name: string;
  displayName: string;
  layer: 'Layer 2' | 'Layer 3' | 'Cross-Layer Ops';
  role: string;
  deliverables: string[];
  samplePrompt: string;
}

interface PipelinePreset {
  id: string;
  name: string;
  description: string;
  steps: string[];
  defaultPrompt: string;
}

interface PersistedStep {
  stepNumber: number;
  agentName: string;
  displayName: string;
  durationMs: number;
  summary: string;
  firewallPassed: boolean;
  output: Record<string, unknown>;
}

interface AgentRunRecord {
  id: string;
  ownerId: string;
  ownerEmail: string;
  agentName: string;
  mode: 'single' | 'pipeline';
  prompt: string;
  status: 'pending_approval' | 'approved' | 'rejected';
  summary: string;
  output: Record<string, unknown>;
  steps?: PersistedStep[];
  firewallPassed: boolean;
  reviewNotes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

type ConsoleMode = 'single' | 'pipeline';
type ConsoleSection = 'execution' | 'performance' | 'registry';
type RunFilter = 'all' | 'pending_approval' | 'approved' | 'rejected';

function makeSafeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clampString(value: string, maxLen: number): string {
  const clean = value.trim();
  if (!clean) return 'N/A';
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 3)}...`;
}

function sanitizeForFirestore(value: unknown, depth = 0): unknown {
  if (depth > 8) return String(value);
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeForFirestore(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeForFirestore(v, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

export function AgentCommandConsole() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [agents, setAgents] = useState<AgentMeta[]>([]);
  const [pipelines, setPipelines] = useState<PipelinePreset[]>([]);
  const [catalogError, setCatalogError] = useState('');

  const [consoleSection, setConsoleSection] = useState<ConsoleSection>('execution');
  const [consoleMode, setConsoleMode] = useState<ConsoleMode>('pipeline');
  const [selectedAgentName, setSelectedAgentName] = useState<string>('dtfVisualDirectorAgent');
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('dtf-to-popcustoms');
  const [useCustomChain, setUseCustomChain] = useState(false);
  const [customChainSteps, setCustomChainSteps] = useState<string[]>([
    'dtfVisualDirectorAgent',
    'sovereignConversionAgent',
    'web3OpsAgent',
    'revenueCoordinatorAgent',
  ]);
  const [directivePrompt, setDirectivePrompt] = useState<string>('');

  const [isExecuting, setIsExecuting] = useState(false);
  const [executionError, setExecutionError] = useState('');

  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<RunFilter>('all');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [reviewNoteDraft, setReviewNoteDraft] = useState<string>('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 1. Track Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. Load registered worker agents and pipeline presets from server.ts
  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const res = await fetch('/api/agents');
        const payload = (await res.json()) as {
          ok: boolean;
          agents?: AgentMeta[];
          pipelines?: PipelinePreset[];
          error?: string;
        };
        if (!res.ok || !payload.ok) {
          throw new Error(payload.error || 'Failed to load registered worker agents.');
        }
        if (active) {
          const loadedAgents = payload.agents ?? [];
          const loadedPipelines = payload.pipelines ?? [];
          setAgents(loadedAgents);
          setPipelines(loadedPipelines);
          if (loadedPipelines.length > 0) {
            setSelectedPipelineId(loadedPipelines[0].id);
            setDirectivePrompt(loadedPipelines[0].defaultPrompt);
          } else if (loadedAgents.length > 0) {
            setSelectedAgentName(loadedAgents[0].name);
            setDirectivePrompt(loadedAgents[0].samplePrompt);
          }
        }
      } catch (err) {
        if (active) {
          setCatalogError(err instanceof Error ? err.message : String(err));
        }
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  // 3. Subscribe to persisted agentRuns in Firestore only for the verified authorized operator
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !user.emailVerified ||
      user.email !== BOOTSTRAPPED_ADMIN_EMAIL
    ) {
      setRuns([]);
      setRunsLoading(false);
      return;
    }

    setRunsLoading(true);
    const runsRef = collection(db, 'agentRuns');
    const runsQuery = query(runsRef);

    const unsubscribe = onSnapshot(
      runsQuery,
      (snapshot) => {
        const nextRuns: AgentRunRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AgentRunRecord, 'id'>),
        }));
        nextRuns.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() ?? 0;
          const bTime = b.createdAt?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
        setRuns(nextRuns);
        setRunsLoading(false);
        setSelectedRunId((prev) => {
          if (prev && nextRuns.some((r) => r.id === prev)) return prev;
          return nextRuns[0]?.id ?? null;
        });
      },
      (error) => {
        setRunsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'agentRuns');
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const activeAgentMeta = useMemo(
    () => agents.find((a) => a.name === selectedAgentName) ?? agents[0],
    [agents, selectedAgentName]
  );

  const activePipelinePreset = useMemo(
    () => pipelines.find((p) => p.id === selectedPipelineId) ?? pipelines[0],
    [pipelines, selectedPipelineId]
  );

  const filteredRuns = useMemo(() => {
    if (statusFilter === 'all') return runs;
    return runs.filter((r) => r.status === statusFilter);
  }, [runs, statusFilter]);

  const selectedRun = useMemo(
    () => runs.find((r) => r.id === selectedRunId) ?? filteredRuns[0] ?? null,
    [runs, selectedRunId, filteredRuns]
  );

  useEffect(() => {
    setReviewNoteDraft(selectedRun?.reviewNotes ?? '');
  }, [selectedRun?.id, selectedRun?.reviewNotes]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In could not be completed. Please allow popups and try again.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutOperator();
    setSelectedRunId(null);
  };

  const handleSelectAgent = (agent: AgentMeta) => {
    setConsoleMode('single');
    setSelectedAgentName(agent.name);
    setDirectivePrompt(agent.samplePrompt);
    setExecutionError('');
  };

  const handleSelectPipeline = (preset: PipelinePreset) => {
    setConsoleMode('pipeline');
    setUseCustomChain(false);
    setSelectedPipelineId(preset.id);
    setDirectivePrompt(preset.defaultPrompt);
    setExecutionError('');
  };

  const toggleCustomAgent = (agentName: string) => {
    setCustomChainSteps((prev) => {
      if (prev.includes(agentName)) {
        return prev.filter((name) => name !== agentName);
      }
      if (prev.length >= 6) return prev;
      return [...prev, agentName];
    });
  };

  const handleExecute = async () => {
    if (!user || !user.email) return;
    const trimmedPrompt = directivePrompt.trim();
    if (!trimmedPrompt) {
      setExecutionError('Enter a directive or select a preset before running.');
      return;
    }
    if (consoleMode === 'pipeline' && useCustomChain && customChainSteps.length === 0) {
      setExecutionError('Select at least one worker agent for your custom chain.');
      return;
    }

    setExecutionError('');
    setIsExecuting(true);

    try {
      const idToken = await user.getIdToken();
      if (consoleMode === 'single') {
        const res = await fetch(`/api/agents/${encodeURIComponent(selectedAgentName)}/run`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ prompt: trimmedPrompt }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          result?: {
            agentName: string;
            summary: string;
            firewallPassed: boolean;
            output: Record<string, unknown>;
          };
        };
        if (!res.ok || !data.ok || !data.result) {
          throw new Error(data.error || 'Worker agent execution failed.');
        }

        const runId = makeSafeDocId('run');
        const path = `agentRuns/${runId}`;
        try {
          await setDoc(doc(db, 'agentRuns', runId), {
            ownerId: user.uid,
            ownerEmail: user.email,
            agentName: data.result.agentName,
            mode: 'single',
            prompt: clampString(trimmedPrompt, 2000),
            status: 'pending_approval',
            summary: clampString(data.result.summary, 1000),
            output: sanitizeForFirestore(data.result.output) as Record<string, unknown>,
            firewallPassed: Boolean(data.result.firewallPassed),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setSelectedRunId(runId);
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.CREATE, path);
        }
      } else {
        const res = await fetch('/api/agents/pipeline/run', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            prompt: trimmedPrompt,
            pipelineId: useCustomChain ? undefined : selectedPipelineId,
            customSteps: useCustomChain ? customChainSteps : undefined,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          pipeline?: {
            pipelineName: string;
            summary: string;
            firewallPassed: boolean;
            steps: PersistedStep[];
            popCustomsPayload: Record<string, unknown>;
            finalRecommendations: string[];
          };
        };
        if (!res.ok || !data.ok || !data.pipeline) {
          throw new Error(data.error || 'Revenue Coordinator pipeline failed.');
        }

        const runId = makeSafeDocId('pipe');
        const path = `agentRuns/${runId}`;
        const boundedSteps = data.pipeline.steps.slice(0, 10).map((s) => ({
          stepNumber: s.stepNumber,
          agentName: s.agentName,
          displayName: s.displayName,
          durationMs: s.durationMs,
          summary: clampString(s.summary, 400),
          firewallPassed: Boolean(s.firewallPassed),
          output: sanitizeForFirestore(s.output) as Record<string, unknown>,
        }));

        try {
          await setDoc(doc(db, 'agentRuns', runId), {
            ownerId: user.uid,
            ownerEmail: user.email,
            agentName: 'revenuePipeline',
            mode: 'pipeline',
            prompt: clampString(trimmedPrompt, 2000),
            status: 'pending_approval',
            summary: clampString(data.pipeline.summary, 1000),
            output: sanitizeForFirestore({
              pipelineName: data.pipeline.pipelineName,
              popCustomsPayload: data.pipeline.popCustomsPayload,
              finalRecommendations: data.pipeline.finalRecommendations,
            }) as Record<string, unknown>,
            steps: boundedSteps,
            firewallPassed: Boolean(data.pipeline.firewallPassed),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setSelectedRunId(runId);
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.CREATE, path);
        }
      }
    } catch (err) {
      setExecutionError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsExecuting(false);
    }
  };

  const handleDecision = async (run: AgentRunRecord, decision: 'approved' | 'rejected') => {
    setReviewBusy(true);
    const path = `agentRuns/${run.id}`;
    try {
      await updateDoc(doc(db, 'agentRuns', run.id), {
        status: decision,
        reviewNotes: clampString(
          reviewNoteDraft ||
            (decision === 'approved'
              ? 'Approved for CCR LLC commercial release.'
              : 'Rejected — revise brief before commercial release.'),
          1000
        ),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setReviewBusy(false);
    }
  };

  const handleDeleteRun = async (runId: string) => {
    const path = `agentRuns/${runId}`;
    try {
      await deleteDoc(doc(db, 'agentRuns', runId));
      if (selectedRunId === runId) {
        setSelectedRunId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleCopyJson = async (run: AgentRunRecord) => {
    const payload = JSON.stringify(
      {
        id: run.id,
        agentName: run.agentName,
        mode: run.mode,
        status: run.status,
        summary: run.summary,
        firewallPassed: run.firewallPassed,
        output: run.output,
        steps: run.steps ?? undefined,
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(run.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Fallback ignored
    }
  };

  // Loading auth state
  if (!authReady) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-20 flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 text-sm text-[#57534E]">
          <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
          <span>Verifying operator session...</span>
        </div>
      </main>
    );
  }

  // Firebase Google Sign-In Gate
  if (!user) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-xl mx-auto bg-white border border-[#E5E1DA] rounded-lg p-8 sm:p-10 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9E1B24]">
              <Lock className="w-3.5 h-3.5" />
              <span>Firebase Google Authentication Gate</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161514]">
              Red Feather Dynasty Agent Command Console
            </h1>
            <p className="text-sm text-[#44403C] leading-relaxed">
              Sign in with your verified Google account to trigger, monitor, and approve outputs
              from all 8 CCR LLC headless worker agents and run multi-agent Revenue Coordinator
              chains into PopCustoms.
            </p>
          </div>

          <div className="border-t border-b border-[#F0ECE4] py-4 grid grid-cols-2 gap-4 text-xs text-[#57534E]">
            <div>
              <span className="font-mono font-semibold text-[#161514] block">8 Headless Workers</span>
              <span>DTF, Conversion, Revenue Router, Layer 2, Strategy, Web3, Media, Archives</span>
            </div>
            <div>
              <span className="font-mono font-semibold text-[#161514] block">Approval Ledger</span>
              <span>Firestore-backed run history with Layer 3 Zero-Firewall-Leak auditing</span>
            </div>
          </div>

          {authError && (
            <p role="alert" className="text-xs font-medium text-[#9E1B24]">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting Google Account...</span>
              </>
            ) : (
              <>
                <span>Sign In With Google to Enter Command Hub</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </main>
    );
  }

  const isAdminOperator = user.email === BOOTSTRAPPED_ADMIN_EMAIL;
  const pendingCount = runs.filter((r) => r.status === 'pending_approval').length;
  const approvedCount = runs.filter((r) => r.status === 'approved').length;

  return (
    <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Workspace Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E1DA]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
            <span>Master dApp Command Hub</span>
            <span aria-hidden="true">/</span>
            <span>CCR LLC &amp; Red Feather Dynasty</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-[#161514]">{user.email}</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161514]">
            Agent Command Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-[#57534E] block">Registered Workers</span>
            <span className="font-mono font-semibold text-[#161514] tabular-nums">
              {agents.length} / 8
            </span>
          </div>
          <div>
            <span className="text-[#57534E] block">Pending Approval</span>
            <span className="font-mono font-semibold text-[#9E1B24] tabular-nums">
              {pendingCount}
            </span>
          </div>
          <div>
            <span className="text-[#57534E] block">Approved Releases</span>
            <span className="font-mono font-semibold text-[#166534] tabular-nums">
              {approvedCount}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#44403C] bg-white border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Workspace Mode Switcher: Execution Console vs Admin Agent Registry */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Command Console Workspaces"
          className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={consoleSection === 'execution'}
            onClick={() => setConsoleSection('execution')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              consoleSection === 'execution'
                ? 'bg-white text-[#161514] shadow-xs'
                : 'text-[#57534E] hover:text-[#161514]'
            }`}
          >
            Execution &amp; Pipelines
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={consoleSection === 'performance'}
            onClick={() => setConsoleSection('performance')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              consoleSection === 'performance'
                ? 'bg-white text-[#161514] shadow-xs'
                : 'text-[#57534E] hover:text-[#161514]'
            }`}
          >
            Performance &amp; Telemetry
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={consoleSection === 'registry'}
            onClick={() => setConsoleSection('registry')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              consoleSection === 'registry'
                ? 'bg-white text-[#161514] shadow-xs'
                : 'text-[#57534E] hover:text-[#161514]'
            }`}
          >
            Admin Mode · Agent Registry &amp; Workstations
          </button>
        </div>

        <span className="text-xs text-[#57534E]">
          {consoleSection === 'registry'
            ? 'Edit live subordinate system prompts and redfeatherdynasty.com domain routing'
            : consoleSection === 'performance'
              ? 'Monitor request latency, success rates, and Gemini token consumption across all 8 agents'
              : 'Trigger individual workers or chained Revenue Coordinator workflows'}
        </span>
      </div>

      {catalogError && (
        <div role="alert" className="p-4 bg-white border border-[#9E1B24]/30 rounded-lg text-xs text-[#9E1B24]">
          Agent registry could not be loaded: {catalogError}
        </div>
      )}

      {consoleSection === 'registry' ? (
        <AgentRegistryPanel user={user} />
      ) : consoleSection === 'performance' ? (
        <AgentPerformanceDashboard
          user={user}
          onOpenExecution={(workerModule) => {
            const found = agents.find((a) => a.name === workerModule);
            if (found) {
              handleSelectAgent(found);
            }
            setConsoleSection('execution');
          }}
        />
      ) : (
        /* Main Dashboard Layout: Sidebar (Worker Roster) + Main Execution & Approval Canvas */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Execution Mode & 8-Agent Roster */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="p-1 bg-[#EAE6DF] rounded-md grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setConsoleMode('pipeline');
                if (activePipelinePreset) {
                  setDirectivePrompt(activePipelinePreset.defaultPrompt);
                }
              }}
              className={`px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                consoleMode === 'pipeline'
                  ? 'bg-white text-[#161514] shadow-xs'
                  : 'text-[#57534E] hover:text-[#161514]'
              }`}
            >
              Chained Pipelines
            </button>
            <button
              type="button"
              onClick={() => {
                setConsoleMode('single');
                if (activeAgentMeta) {
                  setDirectivePrompt(activeAgentMeta.samplePrompt);
                }
              }}
              className={`px-3 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                consoleMode === 'single'
                  ? 'bg-white text-[#161514] shadow-xs'
                  : 'text-[#57534E] hover:text-[#161514]'
              }`}
            >
              Single Workers (8)
            </button>
          </div>

          {consoleMode === 'pipeline' ? (
            <div className="bg-white border border-[#E5E1DA] rounded-lg divide-y divide-[#E5E1DA]">
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#161514]">
                  Revenue Coordinator Chains
                </span>
                <button
                  type="button"
                  onClick={() => setUseCustomChain((prev) => !prev)}
                  className="text-xs font-medium text-[#9E1B24] hover:underline cursor-pointer"
                >
                  {useCustomChain ? 'Use Presets' : 'Custom Chain'}
                </button>
              </div>

              {!useCustomChain ? (
                pipelines.map((preset) => {
                  const active = preset.id === selectedPipelineId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPipeline(preset)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? 'bg-[#FDF8F8]' : 'hover:bg-[#F7F5F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            active ? 'text-[#9E1B24]' : 'text-[#161514]'
                          }`}
                        >
                          {preset.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                        {preset.description}
                      </p>
                      <p className="mt-2 font-mono text-[11px] text-[#78716C]">
                        {preset.steps.join(' -> ')}
                      </p>
                    </button>
                  );
                })
              ) : (
                <div className="p-4 space-y-3">
                  <p className="text-xs text-[#57534E]">
                    Select up to 6 worker agents in execution order:
                  </p>
                  <div className="space-y-1.5">
                    {agents.map((agent) => {
                      const idx = customChainSteps.indexOf(agent.name);
                      const checked = idx > -1;
                      return (
                        <button
                          key={agent.name}
                          type="button"
                          onClick={() => toggleCustomAgent(agent.name)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs transition-colors cursor-pointer ${
                            checked
                              ? 'border-[#9E1B24] bg-[#FDF8F8] text-[#161514] font-semibold'
                              : 'border-[#E5E1DA] bg-white text-[#57534E] hover:border-[#D6D3CD]'
                          }`}
                        >
                          <span className="truncate">{agent.displayName}</span>
                          <span className="font-mono text-[11px] shrink-0">
                            {checked ? `Step ${idx + 1}` : '+ Add'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-[#E5E1DA] rounded-lg divide-y divide-[#E5E1DA]">
              {agents.map((agent) => {
                const active = agent.name === selectedAgentName;
                return (
                  <button
                    key={agent.name}
                    type="button"
                    onClick={() => handleSelectAgent(agent)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-[#FDF8F8]' : 'hover:bg-[#F7F5F2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          active ? 'text-[#9E1B24]' : 'text-[#161514]'
                        }`}
                      >
                        {agent.displayName}
                      </span>
                      <span className="text-[11px] text-[#78716C] shrink-0">{agent.layer}</span>
                    </div>
                    <p className="font-mono text-[11px] text-[#78716C] mt-0.5">{agent.name}.ts</p>
                    <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">{agent.role}</p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Main Viewport: Execution Trigger + Real-Time Persisted Queue + Output Inspector */}
        <div className="lg:col-span-8 space-y-6">
          {/* Execution Directive Panel */}
          <section className="bg-white border border-[#E5E1DA] rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#9E1B24]">
                  {consoleMode === 'pipeline'
                    ? 'POST /api/agents/pipeline/run · Revenue Coordinator Task Router'
                    : `POST /api/agents/${selectedAgentName}/run`}
                </p>
                <h2 className="font-sans text-lg font-semibold text-[#161514] mt-0.5">
                  {consoleMode === 'pipeline'
                    ? useCustomChain
                      ? `Custom Chain (${customChainSteps.length} Workers)`
                      : activePipelinePreset?.name || 'Multi-Agent Pipeline'
                    : activeAgentMeta?.displayName || selectedAgentName}
                </h2>
              </div>

              {consoleMode === 'single' && activeAgentMeta && (
                <span className="text-xs text-[#57534E]">{activeAgentMeta.layer}</span>
              )}
            </div>

            {consoleMode === 'pipeline' && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#44403C] bg-[#F7F5F2] border border-[#E5E1DA] rounded-md px-3.5 py-2.5">
                <GitBranch className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                <span className="font-mono text-[11px]">
                  {(useCustomChain ? customChainSteps : activePipelinePreset?.steps ?? []).join(
                    '  ->  '
                  )}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="agent-directive-input"
                className="block text-xs font-medium text-[#44403C]"
              >
                Commercial Directive / Product Brief
              </label>
              <textarea
                id="agent-directive-input"
                rows={3}
                maxLength={2000}
                value={directivePrompt}
                onChange={(e) => setDirectivePrompt(e.target.value)}
                placeholder="Describe the DTF garment launch, Layer 2 guide, conversion campaign, or Polygon USDC check..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24] resize-y"
              />
              <div className="flex items-center justify-between text-[11px] text-[#78716C]">
                <span>Shared Gemini API key executed server-side · Strict Layer 3 Firewall</span>
                <span className="font-mono tabular-nums">{directivePrompt.length} / 2000</span>
              </div>
            </div>

            {executionError && (
              <div
                role="alert"
                className="p-3 bg-[#FDF8F8] border border-[#9E1B24]/30 rounded-md text-xs text-[#9E1B24]"
              >
                {executionError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <span className="text-xs text-[#57534E]">
                Outputs persist automatically to Firestore for operator approval.
              </span>
              <button
                type="button"
                disabled={isExecuting}
                onClick={handleExecute}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {consoleMode === 'pipeline'
                        ? 'Executing Chained Pipeline...'
                        : 'Running Worker Agent...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {consoleMode === 'pipeline' ? 'Run Chained Pipeline' : 'Execute Worker Agent'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Persisted Runs Table & Approval Queue */}
          <section className="bg-white border border-[#E5E1DA] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E1DA] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-base font-semibold text-[#161514]">
                  Execution Ledger &amp; Approval Queue
                </h2>
                <p className="text-xs text-[#57534E]">
                  Live Firestore ledger for {isAdminOperator ? 'all CCR LLC runs' : 'your runs'}
                </p>
              </div>

              <div className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md text-xs">
                {(
                  [
                    ['all', 'All'],
                    ['pending_approval', 'Pending'],
                    ['approved', 'Approved'],
                    ['rejected', 'Rejected'],
                  ] as [RunFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`px-2.5 py-1 font-medium rounded transition-colors cursor-pointer ${
                      statusFilter === key
                        ? 'bg-white text-[#161514] shadow-xs'
                        : 'text-[#57534E] hover:text-[#161514]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {runsLoading ? (
              <div className="p-8 text-center text-xs text-[#57534E] inline-flex items-center justify-center w-full gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
                <span>Syncing execution ledger...</span>
              </div>
            ) : filteredRuns.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#161514]">No runs recorded yet.</p>
                <p className="text-xs text-[#57534E] max-w-md mx-auto">
                  Trigger a single worker agent or run the Revenue Coordinator pipeline above to
                  generate structured JSON artifacts for approval.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E1DA] bg-[#F7F5F2] text-[#57534E]">
                      <th className="py-2.5 px-4 font-semibold">Agent / Chain</th>
                      <th className="py-2.5 px-4 font-semibold">Summary</th>
                      <th className="py-2.5 px-4 font-semibold">Firewall</th>
                      <th className="py-2.5 px-4 font-semibold">Status</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {filteredRuns.map((run) => {
                      const isSelected = selectedRun?.id === run.id;
                      return (
                        <tr
                          key={run.id}
                          onClick={() => setSelectedRunId(run.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#FDF8F8]' : 'hover:bg-[#F7F5F2]/70'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono text-[11px] font-medium text-[#161514] whitespace-nowrap">
                            {run.agentName}
                          </td>
                          <td className="py-3 px-4 text-[#44403C] max-w-xs truncate">
                            {run.summary}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {run.firewallPassed ? (
                              <span className="inline-flex items-center gap-1 text-[#166534] font-medium">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Clean
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#9E1B24] font-medium">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Flagged
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {run.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 text-[#166534] font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approved
                              </span>
                            )}
                            {run.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 text-[#9E1B24] font-semibold">
                                <XCircle className="w-3.5 h-3.5" />
                                Rejected
                              </span>
                            )}
                            {run.status === 'pending_approval' && (
                              <span className="text-[#B45309] font-semibold">Pending Review</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRunId(run.id);
                              }}
                              className="text-[#9E1B24] hover:underline font-medium cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Selected Run Output Inspector & Operator Approval Controls */}
          {selectedRun && (
            <section className="bg-white border border-[#E5E1DA] rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E1DA] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#57534E]">
                    <span className="font-mono text-[#161514]">{selectedRun.agentName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedRun.mode === 'pipeline' ? 'Chained Pipeline' : 'Single Worker'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{selectedRun.id}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#161514] mt-1">
                    {selectedRun.summary}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyJson(selectedRun)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#161514] bg-[#F7F5F2] border border-[#D6D3CD] hover:border-[#161514] rounded-md cursor-pointer"
                  >
                    {copiedId === selectedRun.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#166534]" />
                        <span>Copied JSON</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRun(selectedRun.id)}
                    aria-label="Delete run record"
                    className="p-1.5 text-[#57534E] hover:text-[#9E1B24] border border-transparent hover:border-[#E5E1DA] rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Pipeline Step Breakdown (if chained run) */}
              {selectedRun.steps && selectedRun.steps.length > 0 && (
                <div className="px-6 py-4 border-b border-[#E5E1DA] bg-[#F7F5F2]/60 space-y-3">
                  <p className="text-xs font-semibold text-[#161514]">
                    Chained Execution Trace ({selectedRun.steps.length} Stages)
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedRun.steps.map((step) => (
                      <div
                        key={`${selectedRun.id}-step-${step.stepNumber}`}
                        className="p-3.5 bg-white border border-[#E5E1DA] rounded-md space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#161514]">
                            0{step.stepNumber}. {step.displayName}
                          </span>
                          <span className="font-mono text-[11px] text-[#78716C] tabular-nums">
                            {(step.durationMs / 1000).toFixed(1)}s
                          </span>
                        </div>
                        <p className="text-xs text-[#57534E] leading-relaxed">{step.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Approval Action Bar */}
              <div className="px-6 py-4 border-b border-[#E5E1DA] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="text"
                    maxLength={1000}
                    value={reviewNoteDraft}
                    onChange={(e) => setReviewNoteDraft(e.target.value)}
                    disabled={selectedRun.status !== 'pending_approval' && !isAdminOperator}
                    placeholder="Add operator approval notes (e.g., Ready for PopCustoms Batch 02 push)..."
                    className="flex-1 px-3 py-2 text-xs bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24] disabled:bg-[#F7F5F2]"
                  />

                  {(selectedRun.status === 'pending_approval' || isAdminOperator) && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => handleDecision(selectedRun, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve Output</span>
                      </button>
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => handleDecision(selectedRun, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#9E1B24] bg-white border border-[#9E1B24] hover:bg-[#FDF8F8] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>

                {selectedRun.status !== 'pending_approval' && (
                  <p className="text-xs text-[#57534E]">
                    Decision locked as{' '}
                    <span className="font-semibold text-[#161514]">{selectedRun.status}</span>
                    {selectedRun.reviewNotes ? ` — "${selectedRun.reviewNotes}"` : ''}
                  </p>
                )}
              </div>

              {/* Structured JSON Payload Viewer */}
              <div className="p-6 bg-[#181716] text-[#F5F2ED] overflow-x-auto max-h-[460px]">
                <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                  <code>
                    {JSON.stringify(
                      selectedRun.steps
                        ? {
                            popCustomsAndSummary: selectedRun.output,
                            stageArtifacts: selectedRun.steps,
                          }
                        : selectedRun.output,
                      null,
                      2
                    )}
                  </code>
                </pre>
              </div>
            </section>
          )}
        </div>
        </div>
      )}
    </main>
  );
}
