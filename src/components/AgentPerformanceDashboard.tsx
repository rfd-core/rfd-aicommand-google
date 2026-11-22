import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { auth, User } from '../lib/firebase';

export type MetricsWindow = '1h' | '24h' | '7d' | '30d' | 'all';
export type RoutingTier = 'RFD_CLOUD_CORE' | 'OVH_BAREMETAL' | 'WEB3_IPFS_NODE';

export interface AgentLatencyPoint {
  timestamp: string;
  durationMs: number;
  success: boolean;
  totalTokens: number;
}

export interface AgentPerformanceSummary {
  agentId: string;
  workerModule: string;
  agentName: string;
  role: string;
  nodeName: string;
  environment: RoutingTier;
  domainScope: string;
  domainEndpoint: string;
  primaryModel: string;
  nodeStatus: 'ONLINE' | 'STANDBY' | 'OFFLINE';
  totalRequests: number;
  successCount: number;
  errorCount: number;
  successRate: number | null;
  firewallPassCount?: number;
  firewallFlagCount?: number;
  firewallPassRate?: number | null;
  avgLatencyMs: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  avgTokensPerRequest: number;
  lastExecutedAt: string | null;
  lastStatus: 'SUCCESS' | 'ERROR' | 'IDLE';
  latencySeries: AgentLatencyPoint[];
}

export interface PerformanceOverview {
  window: MetricsWindow;
  generatedAt: string;
  registeredAgents: number;
  onlineNodes: number;
  activeAgentsWithRuns: number;
  totalRequests: number;
  totalSuccesses: number;
  totalErrors: number;
  fleetSuccessRate: number | null;
  fleetFirewallPassRate?: number | null;
  totalFirewallFlags?: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
}

export interface AgentExecutionEvent {
  id: string;
  agentId: string;
  workerModule: string;
  agentName: string;
  model: string;
  nodeName: string;
  domainScope: string;
  domainEndpoint: string;
  timestamp: string;
  durationMs: number;
  success: boolean;
  firewallPassed?: boolean;
  firewallFlags?: string[];
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  errorMessage?: string;
}

interface AdminMetricsResponse {
  ok: boolean;
  overview?: PerformanceOverview;
  agents?: AgentPerformanceSummary[];
  recentEvents?: AgentExecutionEvent[];
  operator?: { uid: string; email: string } | null;
  error?: string;
}

export interface AgentPerformanceDashboardProps {
  user?: User | null;
  onOpenExecution?: (workerModule: string) => void;
}

type TierFilter = 'ALL' | RoutingTier;
type SortKey =
  | 'agentName'
  | 'totalRequests'
  | 'successRate'
  | 'avgLatencyMs'
  | 'p95LatencyMs'
  | 'promptTokens'
  | 'completionTokens'
  | 'totalTokens'
  | 'lastExecutedAt';

const WINDOW_OPTIONS: Array<{ value: MetricsWindow; label: string }> = [
  { value: '1h', label: '1H' },
  { value: '24h', label: '24H' },
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: 'all', label: 'All Time' },
];

const TIER_OPTIONS: Array<{ value: TierFilter; label: string }> = [
  { value: 'ALL', label: 'All Tiers' },
  { value: 'RFD_CLOUD_CORE', label: 'RFD_CLOUD_CORE' },
  { value: 'OVH_BAREMETAL', label: 'OVH_BAREMETAL' },
  { value: 'WEB3_IPFS_NODE', label: 'WEB3_IPFS_NODE' },
];

const PROBE_PROMPTS: Record<string, string> = {
  dtfVisualDirectorAgent:
    'Generate a concise 300 DPI DTF print specification and PopCustoms checklist for the Edition 01 480gsm Obsidian Crest Hoodie (144-unit run).',
  sovereignConversionAgent:
    'Draft a concise conversion headline pair and order-bump summary bundling The First 144 digital guide with a Layer 3 DTF hoodie via redfeatherdynasty.com.',
  revenueCoordinatorAgent:
    'Produce a brief PopCustoms fulfillment sync summary and AOV routing recommendation for an Edition 01 hoodie + First 144 bundle.',
  layer2ProductAgent:
    'Outline a compact digital unlock checklist for The First 144 delivered through tag.redfeatherdynasty.com.',
  strategicArchitectAgent:
    'Summarize unit economics and margin benchmarks for a 144-unit heavyweight DTF apparel drop.',
  web3OpsAgent:
    'Verify Polygon USDC dual-rail checkout metadata and redfeatherdynasty.nft provenance parameters for Edition 01.',
  mediaBroadcastAgent:
    'Write a short 3-scene craftsmanship video outline highlighting 480gsm organic cotton and tag.redfeatherdynasty.com provenance verification.',
  archivesKeeperAgent:
    'Compile a concise Edition 01 batch manifest attestation (#001/144-#144/144) confirming Layer 3 commercial firewall compliance.',
};

function formatLatency(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  return `${Math.round(ms).toLocaleString()} ms`;
}

function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
  return Math.round(num).toLocaleString();
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return 'No runs yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getReliabilityMeta(successRate: number | null): {
  label: string;
  textClass: string;
  barClass: string;
} {
  if (successRate === null) {
    return {
      label: 'Idle',
      textClass: 'text-[#78716C]',
      barClass: 'bg-[#D6D3CD]',
    };
  }
  if (successRate >= 95) {
    return {
      label: 'Nominal',
      textClass: 'text-[#166534]',
      barClass: 'bg-[#166534]',
    };
  }
  if (successRate >= 80) {
    return {
      label: 'Degraded',
      textClass: 'text-[#B45309]',
      barClass: 'bg-[#B45309]',
    };
  }
  return {
    label: 'Critical',
    textClass: 'text-[#9E1B24]',
    barClass: 'bg-[#9E1B24]',
  };
}

export function AgentPerformanceDashboard({
  user,
  onOpenExecution,
}: AgentPerformanceDashboardProps) {
  const activeUser = user ?? auth.currentUser;

  const [timeWindow, setTimeWindow] = useState<MetricsWindow>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [overview, setOverview] = useState<PerformanceOverview | null>(null);
  const [agents, setAgents] = useState<AgentPerformanceSummary[]>([]);
  const [recentEvents, setRecentEvents] = useState<AgentExecutionEvent[]>([]);
  const [verifiedOperatorEmail, setVerifiedOperatorEmail] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const [probingAgentId, setProbingAgentId] = useState<string | null>(null);
  const [probeMessage, setProbeMessage] = useState<string>('');

  const [sortKey, setSortKey] = useState<SortKey>('totalRequests');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const getAuthHeaders = useCallback(async () => {
    const current = activeUser ?? auth.currentUser;
    if (!current) {
      throw new Error(
        'Sign in with your verified Google operator account to query authenticated performance telemetry.'
      );
    }
    const token = await current.getIdToken();
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }, [activeUser]);

  const fetchMetrics = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/admin/metrics?window=${encodeURIComponent(timeWindow)}`, {
          headers,
        });
        const data = (await res.json()) as AdminMetricsResponse;
        if (!res.ok || !data.ok || !data.overview || !Array.isArray(data.agents)) {
          throw new Error(
            data.error || 'Failed to load performance telemetry from /api/admin/metrics.'
          );
        }

        setOverview(data.overview);
        setAgents(data.agents);
        setRecentEvents(data.recentEvents ?? []);
        setVerifiedOperatorEmail(data.operator?.email ?? activeUser?.email ?? '');
        setSelectedAgentId((prev) => {
          if (prev && data.agents!.some((a) => a.agentId === prev)) return prev;
          const withRuns = data.agents!.find((a) => a.totalRequests > 0);
          return withRuns?.agentId ?? data.agents![0]?.agentId ?? null;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [getAuthHeaders, timeWindow, activeUser?.email]
  );

  useEffect(() => {
    void fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void fetchMetrics(true);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, fetchMetrics]);

  const handleRunLiveProbe = async (agent: AgentPerformanceSummary) => {
    setProbingAgentId(agent.agentId);
    setProbeMessage('');
    setError('');
    try {
      const headers = await getAuthHeaders();
      const prompt =
        PROBE_PROMPTS[agent.workerModule] ??
        `Execute a concise Layer 3 commercial verification check for ${agent.agentName} via ${agent.domainScope}.`;

      const res = await fetch(`/api/agents/${encodeURIComponent(agent.workerModule)}/run`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt }),
      });

      const payload = (await res.json()) as {
        ok: boolean;
        error?: string;
        result?: {
          durationMs?: number;
          model?: string;
        };
      };

      await fetchMetrics(true);

      if (!res.ok || !payload.ok) {
        throw new Error(
          payload.error || `Diagnostic probe failed for ${agent.agentName} (recorded in telemetry).`
        );
      }

      const latencyLabel = payload.result?.durationMs
        ? formatLatency(payload.result.durationMs)
        : 'completed';
      setSelectedAgentId(agent.agentId);
      setProbeMessage(
        `Live probe succeeded for ${agent.agentName} (${latencyLabel}) — telemetry refreshed.`
      );
      window.setTimeout(() => {
        setProbeMessage((prev) =>
          prev.includes(agent.agentName) ? '' : prev
        );
      }, 4500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setProbingAgentId(null);
    }
  };

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agents.filter((agent) => {
      if (tierFilter !== 'ALL' && agent.environment !== tierFilter) return false;
      if (!q) return true;
      return (
        agent.agentName.toLowerCase().includes(q) ||
        agent.agentId.toLowerCase().includes(q) ||
        agent.workerModule.toLowerCase().includes(q) ||
        agent.nodeName.toLowerCase().includes(q) ||
        agent.domainScope.toLowerCase().includes(q) ||
        agent.primaryModel.toLowerCase().includes(q)
      );
    });
  }, [agents, tierFilter, searchQuery]);

  const sortedAgents = useMemo(() => {
    const copy = [...filteredAgents];
    copy.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'agentName':
          return mul * a.agentName.localeCompare(b.agentName);
        case 'successRate': {
          const av = a.successRate ?? -1;
          const bv = b.successRate ?? -1;
          return mul * (av - bv);
        }
        case 'lastExecutedAt': {
          const av = a.lastExecutedAt ? Date.parse(a.lastExecutedAt) : 0;
          const bv = b.lastExecutedAt ? Date.parse(b.lastExecutedAt) : 0;
          return mul * (av - bv);
        }
        default:
          return mul * (a[sortKey] - b[sortKey]);
      }
    });
    return copy;
  }, [filteredAgents, sortKey, sortDir]);

  const selectedAgent = useMemo(
    () =>
      filteredAgents.find((a) => a.agentId === selectedAgentId) ??
      agents.find((a) => a.agentId === selectedAgentId) ??
      filteredAgents[0] ??
      null,
    [filteredAgents, agents, selectedAgentId]
  );

  useEffect(() => {
    setHoveredPointIdx(null);
  }, [selectedAgent?.agentId]);

  const maxLatencyScale = useMemo(() => {
    const peak = filteredAgents.reduce(
      (max, a) => Math.max(max, a.p95LatencyMs, a.avgLatencyMs),
      0
    );
    return peak > 0 ? Math.ceil(peak * 1.15) : 1000;
  }, [filteredAgents]);

  const maxTokenScale = useMemo(() => {
    const peak = filteredAgents.reduce((max, a) => Math.max(max, a.totalTokens), 0);
    return peak > 0 ? Math.ceil(peak * 1.12) : 1000;
  }, [filteredAgents]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'agentName' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-[#A8A29E] inline ml-1" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#9E1B24] inline ml-1" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#9E1B24] inline ml-1" aria-hidden="true" />
    );
  };

  const firstProbeTarget = agents[0] ?? null;
  const hasAnyRuns = (overview?.totalRequests ?? 0) > 0;

  return (
    <section
      className="space-y-6"
      aria-label="Agent Performance Telemetry Dashboard"
    >
      {/* Control Toolbar */}
      <div className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-sans text-lg font-semibold text-[#161514]">
              Agent Performance &amp; Token Telemetry
            </h2>
            <p className="text-xs text-[#57534E]">
              Authenticated via Firebase ID token (<span className="font-mono">GET /api/admin/metrics</span>)
              {verifiedOperatorEmail && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> Operator:{' '}
                  <span className="font-mono text-[#161514]">{verifiedOperatorEmail}</span>
                </>
              )}
              {overview?.generatedAt && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> Synced{' '}
                  <span className="font-mono tabular-nums">
                    {formatTimestamp(overview.generatedAt)}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Telemetry time window"
              className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md text-xs"
            >
              {WINDOW_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={timeWindow === opt.value}
                  onClick={() => setTimeWindow(opt.value)}
                  className={`px-2.5 py-1 font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    timeWindow === opt.value
                      ? 'bg-white text-[#161514] shadow-xs'
                      : 'text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={autoRefresh}
              onClick={() => setAutoRefresh((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoRefresh
                  ? 'bg-[#FDF8F8] border-[#9E1B24] text-[#9E1B24]'
                  : 'bg-[#F7F5F2] border-[#D6D3CD] text-[#44403C] hover:border-[#161514]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{autoRefresh ? 'Auto-Sync 30s: On' : 'Auto-Sync: Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchMetrics()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#161514] hover:bg-[#292524] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F0ECE4]">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter agents by name, cloud node, domain scope, or model..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F5F2] border border-[#E5E1DA] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by cloud routing tier"
            className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md text-xs overflow-x-auto"
          >
            {TIER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={tierFilter === opt.value}
                onClick={() => setTierFilter(opt.value)}
                className={`px-2.5 py-1 font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierFilter === opt.value
                    ? 'bg-white text-[#161514] shadow-xs'
                    : 'text-[#57534E] hover:text-[#161514]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline Feedback Banners */}
      {error && (
        <div
          role="alert"
          className="p-4 bg-[#FDF8F8] border border-[#9E1B24]/30 rounded-lg flex items-center justify-between gap-4 text-xs text-[#9E1B24]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchMetrics()}
            className="px-3 py-1 font-semibold border border-[#9E1B24]/40 rounded hover:bg-[#9E1B24] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {probeMessage && (
        <div
          role="status"
          className="p-3.5 bg-white border border-[#166534]/35 rounded-lg flex items-center gap-2 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{probeMessage}</span>
        </div>
      )}

      {/* Loading Skeleton State */}
      {loading && !overview ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading performance telemetry">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5E1DA] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1DA]">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="p-5 space-y-2.5 animate-pulse">
                <div className="h-3 w-28 bg-[#EAE6DF] rounded" />
                <div className="h-7 w-24 bg-[#EAE6DF] rounded" />
                <div className="h-3 w-36 bg-[#F0ECE4] rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E5E1DA] rounded-lg p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 w-48 bg-[#EAE6DF] rounded" />
                <div className="space-y-3">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
                    <div key={row} className="h-6 bg-[#F7F5F2] rounded" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Fleet KPI Strip (Single Elevation, Hairline Dividers) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5E1DA] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1DA]">
            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[#57534E] block">
                Fleet Success Rate
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-[#161514] tabular-nums">
                  {overview?.fleetSuccessRate !== null && overview?.fleetSuccessRate !== undefined
                    ? `${overview.fleetSuccessRate.toFixed(1)}%`
                    : '—'}
                </span>
                <span className="text-xs text-[#78716C] font-mono tabular-nums">
                  {overview?.totalRequests.toLocaleString() ?? 0} reqs
                </span>
              </div>
              <p className="text-xs text-[#57534E] font-mono tabular-nums">
                {overview?.totalSuccesses ?? 0} ok · {overview?.totalErrors ?? 0} failed
              </p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[#57534E] block">
                Mean Request Latency
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-[#161514] tabular-nums">
                  {formatLatency(overview?.avgLatencyMs ?? 0)}
                </span>
              </div>
              <p className="text-xs text-[#57534E] font-mono tabular-nums">
                P95 tail: {formatLatency(overview?.p95LatencyMs ?? 0)}
              </p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[#57534E] block">
                Total Token Consumption
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-[#161514] tabular-nums">
                  {formatCompactNumber(overview?.totalTokens ?? 0)}
                </span>
                <span className="text-xs text-[#78716C]">tokens</span>
              </div>
              <p className="text-xs text-[#57534E] font-mono tabular-nums">
                {formatCompactNumber(overview?.totalPromptTokens ?? 0)} prompt ·{' '}
                {formatCompactNumber(overview?.totalCompletionTokens ?? 0)} completion
              </p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[#57534E] block">
                Cloud Mesh &amp; Firewall Audit
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-[#161514] tabular-nums">
                  {overview?.onlineNodes ?? 0} / {overview?.registeredAgents ?? 0}
                </span>
                <span className="text-xs text-[#166534] font-medium">nodes online</span>
              </div>
              <p className="text-xs text-[#57534E] font-mono tabular-nums">
                Layer 3 Firewall:{' '}
                {overview?.fleetFirewallPassRate !== null &&
                overview?.fleetFirewallPassRate !== undefined
                  ? `${overview.fleetFirewallPassRate.toFixed(1)}% clean`
                  : 'Ready'}
                {(overview?.totalFirewallFlags ?? 0) > 0
                  ? ` · ${overview?.totalFirewallFlags} flagged`
                  : ''}
              </p>
            </div>
          </div>

          {/* Empty Telemetry Guidance Banner (Actionable, No Fake Numbers) */}
          {!hasAnyRuns && firstProbeTarget && (
            <div className="bg-white border border-[#E5E1DA] rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#161514]">
                  Awaiting live execution telemetry in this time window
                </h3>
                <p className="text-xs text-[#57534E] max-w-2xl leading-relaxed">
                  All {overview?.registeredAgents ?? 8} registered Red Feather Dynasty agents are
                  instrumented and ready. Run any worker or chained pipeline from the Execution tab,
                  or trigger a live authenticated diagnostic probe below to capture real Gemini
                  latency and token metrics.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={probingAgentId !== null}
                  onClick={() => void handleRunLiveProbe(firstProbeTarget)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {probingAgentId === firstProbeTarget.agentId ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Probing {firstProbeTarget.agentName}...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Run Live Diagnostic Probe</span>
                    </>
                  )}
                </button>
                {onOpenExecution && (
                  <button
                    type="button"
                    onClick={() => onOpenExecution(firstProbeTarget.workerModule)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#44403C] bg-[#F7F5F2] border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Execution Console
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Primary Visualization Row: Latency Comparison + Token Usage Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Chart 1: Request Latency (Avg Bar + P95 Tail Marker) */}
            <article className="bg-white border border-[#E5E1DA] rounded-lg p-6 flex flex-col justify-between space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#161514]">
                    Request Latency by Registered Agent
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Mean execution latency (charcoal bar) with P95 tail indicator (crimson mark)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#57534E]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#161514] rounded-xs inline-block" />
                    Mean
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1 h-3 bg-[#9E1B24] rounded-xs inline-block" />
                    P95
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 flex-1">
                {filteredAgents.map((agent) => {
                  const isSelected = selectedAgent?.agentId === agent.agentId;
                  const avgPct =
                    agent.totalRequests > 0
                      ? Math.min(100, (agent.avgLatencyMs / maxLatencyScale) * 100)
                      : 0;
                  const p95Pct =
                    agent.totalRequests > 0
                      ? Math.min(100, (agent.p95LatencyMs / maxLatencyScale) * 100)
                      : 0;

                  return (
                    <button
                      key={agent.agentId}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.agentId)}
                      className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF8F8] border-[#9E1B24]/40'
                          : 'bg-transparent border-transparent hover:bg-[#F7F5F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                        <span className="font-medium text-[#161514] truncate">
                          {agent.agentName}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#57534E] shrink-0">
                          {agent.totalRequests > 0 ? (
                            <>
                              <span className="text-[#161514] font-semibold">
                                {formatLatency(agent.avgLatencyMs)}
                              </span>
                              <span className="mx-1.5 text-[#A8A29E]">/</span>
                              <span className="text-[#9E1B24]">
                                P95 {formatLatency(agent.p95LatencyMs)}
                              </span>
                            </>
                          ) : (
                            'No runs'
                          )}
                        </span>
                      </div>
                      <div className="relative h-2.5 w-full bg-[#F0ECE4] rounded-xs overflow-visible">
                        <div
                          className="h-full bg-[#161514] rounded-xs transition-all duration-200"
                          style={{ width: `${avgPct}%` }}
                        />
                        {agent.totalRequests > 0 && (
                          <div
                            title={`P95: ${formatLatency(agent.p95LatencyMs)}`}
                            className="absolute top-[-2px] bottom-[-2px] w-1 bg-[#9E1B24] rounded-xs"
                            style={{ left: `calc(${p95Pct}% - 2px)` }}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#F0ECE4] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#78716C]">
                <span>0 ms</span>
                <span>{formatLatency(Math.round(maxLatencyScale / 2))}</span>
                <span>{formatLatency(maxLatencyScale)}</span>
              </div>
            </article>

            {/* Chart 2: Token Usage Breakdown (Prompt vs. Completion Stacked Bars) */}
            <article className="bg-white border border-[#E5E1DA] rounded-lg p-6 flex flex-col justify-between space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#161514]">
                    Token Usage by Registered Agent
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Cumulative Gemini prompt vs. structured completion tokens
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#57534E]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#44403C] rounded-xs inline-block" />
                    Prompt
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#9E1B24] rounded-xs inline-block" />
                    Completion
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 flex-1">
                {filteredAgents.map((agent) => {
                  const isSelected = selectedAgent?.agentId === agent.agentId;
                  const promptPct =
                    agent.totalTokens > 0
                      ? Math.min(100, (agent.promptTokens / maxTokenScale) * 100)
                      : 0;
                  const completionPct =
                    agent.totalTokens > 0
                      ? Math.min(100 - promptPct, (agent.completionTokens / maxTokenScale) * 100)
                      : 0;
                  const fleetShare =
                    overview && overview.totalTokens > 0
                      ? ((agent.totalTokens / overview.totalTokens) * 100).toFixed(0)
                      : null;

                  return (
                    <button
                      key={agent.agentId}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.agentId)}
                      className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF8F8] border-[#9E1B24]/40'
                          : 'bg-transparent border-transparent hover:bg-[#F7F5F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                        <span className="font-medium text-[#161514] truncate">
                          {agent.agentName}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#57534E] shrink-0">
                          {agent.totalTokens > 0 ? (
                            <>
                              <span className="text-[#161514] font-semibold">
                                {agent.totalTokens.toLocaleString()}
                              </span>
                              {fleetShare !== null && (
                                <span className="text-[#78716C] ml-1.5">({fleetShare}%)</span>
                              )}
                            </>
                          ) : (
                            '0 tokens'
                          )}
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-[#F0ECE4] rounded-xs overflow-hidden flex">
                        {promptPct > 0 && (
                          <div
                            title={`Prompt: ${agent.promptTokens.toLocaleString()} tokens`}
                            className="h-full bg-[#44403C] transition-all duration-200"
                            style={{ width: `${promptPct}%` }}
                          />
                        )}
                        {completionPct > 0 && (
                          <div
                            title={`Completion: ${agent.completionTokens.toLocaleString()} tokens`}
                            className="h-full bg-[#9E1B24] transition-all duration-200"
                            style={{ width: `${completionPct}%` }}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#F0ECE4] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#78716C]">
                <span>0</span>
                <span>{formatCompactNumber(Math.round(maxTokenScale / 2))} tokens</span>
                <span>{formatCompactNumber(maxTokenScale)} tokens</span>
              </div>
            </article>
          </div>

          {/* Secondary Row: Reliability Success Rates + Selected Agent Latency Trend Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Success Rate Reliability Panel */}
            <article className="lg:col-span-5 bg-white border border-[#E5E1DA] rounded-lg p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#161514]">
                  Execution Success Rates
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Reliability per registered worker with explicit status labels
                </p>
              </div>

              <div className="space-y-3">
                {filteredAgents.map((agent) => {
                  const meta = getReliabilityMeta(agent.successRate);
                  const isSelected = selectedAgent?.agentId === agent.agentId;
                  return (
                    <button
                      key={agent.agentId}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.agentId)}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF8F8] border-[#9E1B24]/40'
                          : 'border-transparent hover:bg-[#F7F5F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span className="font-medium text-[#161514] truncate">
                          {agent.agentName}
                        </span>
                        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums shrink-0">
                          <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                          <span aria-hidden="true" className="text-[#D6D3CD]">
                            ·
                          </span>
                          <span className="text-[#161514] font-semibold">
                            {agent.successRate !== null ? `${agent.successRate.toFixed(1)}%` : '—'}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-[#F0ECE4] rounded-xs overflow-hidden">
                        <div
                          className={`h-full ${meta.barClass} transition-all duration-200`}
                          style={{ width: `${agent.successRate ?? 0}%` }}
                        />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#78716C]">
                        <span>
                          {agent.successCount} succeeded · {agent.errorCount} failed
                        </span>
                        <span>{agent.nodeName}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </article>

            {/* Selected Agent Drill-Down & Latency Sparkline */}
            <article className="lg:col-span-7 bg-white border border-[#E5E1DA] rounded-lg p-6 flex flex-col justify-between space-y-5">
              {selectedAgent ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F0ECE4]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span className="font-mono text-[#9E1B24]">{selectedAgent.agentId}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{selectedAgent.nodeName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{selectedAgent.primaryModel}</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#161514]">
                        {selectedAgent.agentName} — Execution Profile
                      </h3>
                      <p className="text-xs text-[#57534E] font-mono break-all">
                        {selectedAgent.domainEndpoint}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={probingAgentId !== null}
                        onClick={() => void handleRunLiveProbe(selectedAgent)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {probingAgentId === selectedAgent.agentId ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Probing...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Run Live Probe</span>
                          </>
                        )}
                      </button>
                      {onOpenExecution && (
                        <button
                          type="button"
                          onClick={() => onOpenExecution(selectedAgent.workerModule)}
                          className="px-3 py-2 text-xs font-semibold text-[#44403C] bg-[#F7F5F2] border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Open Worker
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Latency Percentile Ladder */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#F7F5F2] border border-[#E5E1DA] rounded-md p-3.5 text-xs">
                    <div>
                      <span className="text-[#78716C] block">Min</span>
                      <span className="font-mono font-semibold text-[#161514] tabular-nums">
                        {formatLatency(selectedAgent.minLatencyMs)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">P50 Median</span>
                      <span className="font-mono font-semibold text-[#161514] tabular-nums">
                        {formatLatency(selectedAgent.p50LatencyMs)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Mean</span>
                      <span className="font-mono font-semibold text-[#161514] tabular-nums">
                        {formatLatency(selectedAgent.avgLatencyMs)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">P95 Tail</span>
                      <span className="font-mono font-semibold text-[#9E1B24] tabular-nums">
                        {formatLatency(selectedAgent.p95LatencyMs)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Avg Tokens/Req</span>
                      <span className="font-mono font-semibold text-[#161514] tabular-nums">
                        {selectedAgent.avgTokensPerRequest.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Interactive SVG Latency Trend Sparkline */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#44403C]">
                        Recent Request Latency Trend (Last {selectedAgent.latencySeries.length}{' '}
                        Runs)
                      </span>
                      {hoveredPointIdx !== null && selectedAgent.latencySeries[hoveredPointIdx] ? (
                        <span className="font-mono text-[11px] tabular-nums text-[#161514]">
                          {formatLatency(selectedAgent.latencySeries[hoveredPointIdx].durationMs)} ·{' '}
                          {selectedAgent.latencySeries[
                            hoveredPointIdx
                          ].totalTokens.toLocaleString()}{' '}
                          tok ·{' '}
                          {selectedAgent.latencySeries[hoveredPointIdx].success ? 'OK' : 'Error'}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#78716C]">
                          Hover points to inspect run latency &amp; tokens
                        </span>
                      )}
                    </div>

                    {selectedAgent.latencySeries.length === 0 ? (
                      <div className="h-40 border border-dashed border-[#D6D3CD] rounded-md flex flex-col items-center justify-center text-center px-4 space-y-1.5">
                        <Activity className="w-5 h-5 text-[#A8A29E]" aria-hidden="true" />
                        <p className="text-xs font-medium text-[#57534E]">
                          No latency samples recorded for {selectedAgent.agentName} yet.
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          Click &ldquo;Run Live Probe&rdquo; above to capture real request latency
                          and token telemetry.
                        </p>
                      </div>
                    ) : (
                      <LatencySparkline
                        points={selectedAgent.latencySeries}
                        hoveredIdx={hoveredPointIdx}
                        onHover={setHoveredPointIdx}
                      />
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F0ECE4] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
                    <span>
                      Domain Scope:{' '}
                      <span className="font-mono text-[#161514]">{selectedAgent.domainScope}</span>
                    </span>
                    <span>
                      Last Execution:{' '}
                      <span className="font-mono tabular-nums text-[#161514]">
                        {formatTimestamp(selectedAgent.lastExecutedAt)}
                      </span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-xs text-[#57534E]">
                  Select a registered agent to inspect its latency distribution and token profile.
                </div>
              )}
            </article>
          </div>

          {/* High-Density Sortable Per-Agent Performance Table */}
          <section className="bg-white border border-[#E5E1DA] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E1DA] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#161514]">
                  All Registered Agents — Telemetry Breakdown
                </h3>
                <p className="text-xs text-[#57534E]">
                  Showing {sortedAgents.length} of {agents.length} registered workers · Click any
                  column header to sort
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E] font-mono tabular-nums">
                <Layers className="w-3.5 h-3.5 text-[#78716C]" aria-hidden="true" />
                Window: {WINDOW_OPTIONS.find((w) => w.value === timeWindow)?.label}
              </span>
            </div>

            {sortedAgents.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#57534E]">
                No registered agents match the current search or routing tier filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E1DA] bg-[#F7F5F2] text-[#57534E]">
                      <th className="py-2.5 px-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleSort('agentName')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Agent &amp; Cloud Node
                          {renderSortIcon('agentName')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('totalRequests')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Reqs
                          {renderSortIcon('totalRequests')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('successRate')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Success Rate
                          {renderSortIcon('successRate')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('avgLatencyMs')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Avg Latency
                          {renderSortIcon('avgLatencyMs')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('p95LatencyMs')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          P95 Latency
                          {renderSortIcon('p95LatencyMs')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('promptTokens')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Prompt Tok
                          {renderSortIcon('promptTokens')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('completionTokens')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Output Tok
                          {renderSortIcon('completionTokens')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('totalTokens')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Total Tokens
                          {renderSortIcon('totalTokens')}
                        </button>
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort('lastExecutedAt')}
                          className="inline-flex items-center hover:text-[#161514] cursor-pointer"
                        >
                          Last Run
                          {renderSortIcon('lastExecutedAt')}
                        </button>
                      </th>
                      <th className="py-2.5 px-4 font-semibold text-right">Probe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {sortedAgents.map((agent) => {
                      const isSelected = selectedAgent?.agentId === agent.agentId;
                      const rel = getReliabilityMeta(agent.successRate);
                      const isProbing = probingAgentId === agent.agentId;

                      return (
                        <tr
                          key={agent.agentId}
                          onClick={() => setSelectedAgentId(agent.agentId)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#FDF8F8]' : 'hover:bg-[#F7F5F2]/70'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#161514]">{agent.agentName}</div>
                            <div className="font-mono text-[11px] text-[#78716C]">
                              {agent.nodeName} · {agent.environment}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#161514]">
                            {agent.totalRequests.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className={`font-semibold ${rel.textClass}`}>
                              {agent.successRate !== null
                                ? `${agent.successRate.toFixed(1)}%`
                                : '—'}
                            </span>
                            <span className="text-[#78716C] ml-1.5 text-[11px]">{rel.label}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#161514]">
                            {formatLatency(agent.avgLatencyMs)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#9E1B24]">
                            {formatLatency(agent.p95LatencyMs)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57534E]">
                            {agent.promptTokens.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57534E]">
                            {agent.completionTokens.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#161514]">
                            {agent.totalTokens.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-[11px] tabular-nums text-[#57534E] whitespace-nowrap">
                            {formatTimestamp(agent.lastExecutedAt)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              disabled={probingAgentId !== null}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRunLiveProbe(agent);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#161514] bg-white border border-[#D6D3CD] hover:border-[#9E1B24] hover:text-[#9E1B24] disabled:opacity-50 rounded transition-colors cursor-pointer"
                            >
                              {isProbing ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Play className="w-3 h-3" />
                              )}
                              <span>{isProbing ? 'Running' : 'Probe'}</span>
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

          {/* Recent Execution Events Stream */}
          {recentEvents.length > 0 && (
            <section className="bg-white border border-[#E5E1DA] rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E1DA] flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#161514]">
                    Recent Authenticated Execution Log
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    Latest {recentEvents.length} server-instrumented worker invocations
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E1DA] bg-[#F7F5F2] text-[#57534E]">
                      <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                      <th className="py-2.5 px-4 font-semibold">Agent</th>
                      <th className="py-2.5 px-4 font-semibold">Model</th>
                      <th className="py-2.5 px-4 font-semibold">Outcome</th>
                      <th className="py-2.5 px-4 font-semibold">Firewall</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Latency</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Prompt / Output</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Total Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {recentEvents.slice(0, 15).map((evt) => (
                      <tr key={evt.id} className="hover:bg-[#F7F5F2]/60">
                        <td className="py-2.5 px-4 font-mono text-[11px] tabular-nums text-[#57534E] whitespace-nowrap">
                          {formatTimestamp(evt.timestamp)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-[#161514] whitespace-nowrap">
                          {evt.agentName}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-[#57534E] whitespace-nowrap">
                          {evt.model}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {evt.success ? (
                            <span className="inline-flex items-center gap-1 text-[#166534] font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Success
                            </span>
                          ) : (
                            <span
                              title={evt.errorMessage || 'Execution failed'}
                              className="inline-flex items-center gap-1 text-[#9E1B24] font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Failed
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {evt.firewallPassed !== false ? (
                            <span className="inline-flex items-center gap-1 text-[#166534] font-medium">
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Clean
                            </span>
                          ) : (
                            <span
                              title={evt.firewallFlags?.join(', ') || 'Firewall flagged'}
                              className="inline-flex items-center gap-1 text-[#9E1B24] font-medium"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                              Flagged
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#161514] whitespace-nowrap">
                          {formatLatency(evt.durationMs)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#57534E] whitespace-nowrap">
                          {evt.promptTokens.toLocaleString()} /{' '}
                          {evt.completionTokens.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#161514] whitespace-nowrap">
                          {evt.totalTokens.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}

interface LatencySparklineProps {
  points: AgentLatencyPoint[];
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
}

function LatencySparkline({ points, hoveredIdx, onHover }: LatencySparklineProps) {
  const width = 560;
  const height = 156;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 26;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...points.map((p) => p.durationMs), 200);
  const yCeiling = Math.ceil(maxVal * 1.15);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const y = padTop + plotH - (p.durationMs / yCeiling) * plotH;
    return { x, y, point: p, idx };
  });

  const polylineStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaStr =
    coords.length > 1
      ? `${padLeft},${padTop + plotH} ${polylineStr} ${coords[coords.length - 1].x.toFixed(1)},${padTop + plotH}`
      : '';

  const gridLines = [0, 0.5, 1];

  return (
    <div className="w-full border border-[#E5E1DA] bg-[#FCFBF9] rounded-md p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40 overflow-visible"
        role="img"
        aria-label="Agent request latency trend chart"
      >
        {/* Horizontal Gridlines & Y-Axis Labels */}
        {gridLines.map((ratio) => {
          const y = padTop + plotH * (1 - ratio);
          const labelVal = Math.round(yCeiling * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E5E1DA"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#78716C] font-mono text-[10px]"
              >
                {labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}s` : `${labelVal}ms`}
              </text>
            </g>
          );
        })}

        {/* Area Fill */}
        {areaStr && <polygon points={areaStr} fill="#9E1B24" fillOpacity="0.06" />}

        {/* Trend Line */}
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#161514"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylineStr}
          />
        )}

        {/* Data Points */}
        {coords.map(({ x, y, point, idx }) => {
          const isHovered = hoveredIdx === idx;
          const fill = point.success ? '#166534' : '#9E1B24';
          return (
            <g
              key={`${point.timestamp}_${idx}`}
              onMouseEnter={() => onHover(idx)}
              onMouseLeave={() => onHover(null)}
              className="cursor-pointer"
            >
              <circle cx={x} cy={y} r={12} fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 5.5 : 3.5}
                fill={fill}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              {(idx === 0 || idx === coords.length - 1 || isHovered) && (
                <text
                  x={x}
                  y={height - 6}
                  textAnchor={
                    idx === 0 && coords.length > 1
                      ? 'start'
                      : idx === coords.length - 1 && coords.length > 1
                        ? 'end'
                        : 'middle'
                  }
                  className="fill-[#78716C] font-mono text-[9.5px]"
                >
                  #{idx + 1}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
