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
  onOpenExecution,
}: AgentPerformanceDashboardProps) {
  const [timeWindow, setTimeWindow] = useState<MetricsWindow>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [overview, setOverview] = useState<PerformanceOverview | null>(null);
  const [agents, setAgents] = useState<AgentPerformanceSummary[]>([]);
  const [recentEvents, setRecentEvents] = useState<AgentExecutionEvent[]>([]);
  const [verifiedOperatorEmail, setVerifiedOperatorEmail] = useState<string>(
    'command@redfeatherdynasty.com'
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [probingAgentId, setProbingAgentId] = useState<string | null>(null);
  const [probeMessage, setProbeMessage] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('totalRequests');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const getSovereignHeaders = useCallback(() => {
    const agentSecret = import.meta.env.VITE_RFD_AGENT_SECRET as string | undefined;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (agentSecret) {
      headers['X-RFD-Agent-Secret'] = agentSecret;
    }
    return headers;
  }, []);

  const fetchMetrics = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const headers = getSovereignHeaders();
        const res = await fetch(
          `/api/admin/metrics?window=${encodeURIComponent(timeWindow)}`,
          { credentials: 'include', headers }
        );
        const data = (await res.json()) as AdminMetricsResponse;
        if (!res.ok || !data.ok || !data.overview || !Array.isArray(data.agents)) {
          throw new Error(
            data.error || 'Failed to load performance telemetry from /api/admin/metrics.'
          );
        }
        setOverview(data.overview);
        setAgents(data.agents);
        setRecentEvents(data.recentEvents ?? []);
        setVerifiedOperatorEmail(data.operator?.email ?? 'command@redfeatherdynasty.com');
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
    [getSovereignHeaders, timeWindow]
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
      const headers = getSovereignHeaders();
      const prompt =
        PROBE_PROMPTS[agent.workerModule] ??
        `Execute a concise Layer 3 commercial verification check for ${agent.agentName} via ${agent.domainScope}.`;
      const res = await fetch(
        `/api/agents/${encodeURIComponent(agent.workerModule)}/run`,
        {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify({ prompt }),
        }
      );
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
          payload.error ||
            `Diagnostic probe failed for ${agent.agentName} (recorded in telemetry).`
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
        setProbeMessage((prev) => (prev.includes(agent.agentName) ? '' : prev));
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
    <section className="space-y-6" aria-label="Agent Performance Telemetry Dashboard">
      {/* Control Toolbar */}
      <div className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-sans text-lg font-semibold text-[#161514]">
              Agent Performance &amp; Token Telemetry
            </h2>
            <p className="text-xs text-[#57534E]">
              Sovereign Direct Telemetry (<span className="font-mono">GET /api/admin/metrics</span>)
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
          {/* Fleet KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5E1DA] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1DA]">
            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[#57534E] block">
                Fleet Success Rate
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-[#161514] tabular-nums">
                  {overview?.fleetSuccessRate !== null &&
                  overview?.fleetSuccessRate !== undefined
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

          {/* Empty Telemetry Guidance Banner */}
          {!hasAnyRuns && firstProbeTarget && (
            <div className="bg-white border border-[#E5E1DA] rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#161514]">
                  Awaiting live execution telemetry in this time window
                </h3>
                <p className="text-xs text-[#57534E] max-w-2xl leading-relaxed">
                  All {overview?.registeredAgents ?? 8} registered Red Feather Dynasty agents
                  are instrumented and ready. Run any worker or chained pipeline from the
                  Execution tab, or trigger a live diagnostic probe below to capture real Gemini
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredAgents.map((agent) => (
              <article
                key={agent.agentId}
                className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#161514]">{agent.agentName}</h3>
                    <p className="font-mono text-[11px] text-[#78716C]">{agent.agentId}</p>
                  </div>
                  <span className="text-xs font-mono text-[#57534E]">
                    {agent.successRate === null ? '—' : `${agent.successRate.toFixed(1)}% success`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#57534E]">
                  <span>{agent.totalRequests.toLocaleString()} requests</span>
                  <span>Avg {formatLatency(agent.avgLatencyMs)}</span>
                  <span>{formatCompactNumber(agent.totalTokens)} tokens</span>
                  <span>{agent.nodeName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={probingAgentId !== null}
                    onClick={() => void handleRunLiveProbe(agent)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] disabled:opacity-60 rounded-md cursor-pointer"
                  >
                    {probingAgentId === agent.agentId ? 'Probing...' : 'Run Probe'}
                  </button>
                  {onOpenExecution && (
                    <button
                      type="button"
                      onClick={() => onOpenExecution(agent.workerModule)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#44403C] bg-[#F7F5F2] border border-[#D6D3CD] rounded-md cursor-pointer"
                    >
                      Open Worker
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
