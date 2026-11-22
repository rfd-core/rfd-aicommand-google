import fs from 'fs';
import path from 'path';
import {
  getAgentRecord,
  listAgentRecords,
  RegisteredAgentRecord,
  validateAgentId,
  WorkstationEnvironment,
  WorkstationStatus,
} from './agentRegistry.ts';

export type MetricsWindow = '1h' | '24h' | '7d' | '30d' | 'all';

export const VALID_METRICS_WINDOWS: MetricsWindow[] = ['1h', '24h', '7d', '30d', 'all'];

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
  firewallPassed: boolean;
  firewallFlags?: string[];
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  errorMessage?: string;
}

interface AgentMetricsStore {
  version: number;
  updatedAt: string;
  events: AgentExecutionEvent[];
}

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
  environment: WorkstationEnvironment;
  domainScope: string;
  domainEndpoint: string;
  primaryModel: string;
  nodeStatus: WorkstationStatus;
  totalRequests: number;
  successCount: number;
  errorCount: number;
  successRate: number | null;
  firewallPassCount: number;
  firewallFlagCount: number;
  firewallPassRate: number | null;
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
  fleetFirewallPassRate: number | null;
  totalFirewallFlags: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
}

export interface AgentPerformanceReport {
  overview: PerformanceOverview;
  agents: AgentPerformanceSummary[];
  recentEvents: AgentExecutionEvent[];
}

export interface RecordMetricInput {
  agentKey: string;
  model: string;
  durationMs: number;
  success: boolean;
  firewallPassed?: boolean;
  firewallFlags?: string[];
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  errorMessage?: string;
}

const METRICS_STORE_VERSION = 1;
const MAX_STORED_EVENTS = 2000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const METRICS_PATH = path.resolve(DATA_DIR, 'metrics.json');

function ensureSafeMetricsPath(): void {
  if (!METRICS_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid metrics store path configuration.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createEmptyStore(): AgentMetricsStore {
  return {
    version: METRICS_STORE_VERSION,
    updatedAt: new Date().toISOString(),
    events: [],
  };
}

function writeMetricsAtomic(store: AgentMetricsStore): void {
  ensureSafeMetricsPath();
  const tempPath = path.resolve(DATA_DIR, `metrics.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, METRICS_PATH);
}

export function loadMetricsStore(): AgentMetricsStore {
  ensureSafeMetricsPath();
  if (!fs.existsSync(METRICS_PATH)) {
    const empty = createEmptyStore();
    writeMetricsAtomic(empty);
    return empty;
  }

  try {
    const raw = fs.readFileSync(METRICS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AgentMetricsStore>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
      const empty = createEmptyStore();
      writeMetricsAtomic(empty);
      return empty;
    }
    return {
      version: METRICS_STORE_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      events: parsed.events.slice(-MAX_STORED_EVENTS),
    };
  } catch {
    const empty = createEmptyStore();
    writeMetricsAtomic(empty);
    return empty;
  }
}

function sanitizeNonNegativeInt(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

export function recordAgentExecutionMetric(input: RecordMetricInput): AgentExecutionEvent {
  const record: RegisteredAgentRecord | null = getAgentRecord(input.agentKey);
  const promptTokens = sanitizeNonNegativeInt(input.promptTokens);
  const completionTokens = sanitizeNonNegativeInt(input.completionTokens);
  const computedTotal = sanitizeNonNegativeInt(input.totalTokens);
  const totalTokens = computedTotal > 0 ? computedTotal : promptTokens + completionTokens;

  const event: AgentExecutionEvent = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    agentId: record?.agentId ?? input.agentKey,
    workerModule: record?.workerModule ?? input.agentKey,
    agentName: record?.agentName ?? input.agentKey,
    model: input.model || record?.workstation.primaryModel || 'gemini-4-hydrogen',
    nodeName: record?.workstation.nodeName ?? 'RFD-DOMAIN-HUB-01',
    domainScope: record?.workstation.domainScope ?? 'redfeatherdynasty.com',
    domainEndpoint:
      record?.workstation.domainEndpoint ?? 'https://redfeatherdynasty.com/api/agents',
    timestamp: new Date().toISOString(),
    durationMs: sanitizeNonNegativeInt(input.durationMs),
    success: Boolean(input.success),
    firewallPassed: input.firewallPassed !== undefined ? Boolean(input.firewallPassed) : Boolean(input.success),
    firewallFlags: Array.isArray(input.firewallFlags) ? input.firewallFlags.slice(0, 20) : undefined,
    promptTokens,
    completionTokens,
    totalTokens,
    errorMessage: input.errorMessage ? String(input.errorMessage).slice(0, 240) : undefined,
  };

  try {
    const store = loadMetricsStore();
    store.events.push(event);
    if (store.events.length > MAX_STORED_EVENTS) {
      store.events = store.events.slice(-MAX_STORED_EVENTS);
    }
    store.updatedAt = event.timestamp;
    writeMetricsAtomic(store);
  } catch (err) {
    console.error('[AgentMetrics Write Error]', err instanceof Error ? err.message : String(err));
  }

  return event;
}

function computePercentile(sortedValues: number[], percentile: number): number {
  if (sortedValues.length === 0) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sortedValues.length) - 1)
  );
  return Math.round(sortedValues[idx]);
}

function getWindowCutoffMs(window: MetricsWindow): number | null {
  const now = Date.now();
  switch (window) {
    case '1h':
      return now - 60 * 60 * 1000;
    case '24h':
      return now - 24 * 60 * 60 * 1000;
    case '7d':
      return now - 7 * 24 * 60 * 60 * 1000;
    case '30d':
      return now - 30 * 24 * 60 * 60 * 1000;
    case 'all':
    default:
      return null;
  }
}

export function validateMetricsWindow(raw?: string): MetricsWindow {
  if (!raw) return 'all';
  const cleaned = raw.trim().toLowerCase() as MetricsWindow;
  if (!VALID_METRICS_WINDOWS.includes(cleaned)) {
    throw new Error(`Invalid window "${raw}". Allowed values: ${VALID_METRICS_WINDOWS.join(', ')}.`);
  }
  return cleaned;
}

export function getAgentPerformanceReport(options?: {
  window?: MetricsWindow;
  agentId?: string;
}): AgentPerformanceReport {
  const window: MetricsWindow = options?.window ?? 'all';
  const filterAgentId = options?.agentId ? validateAgentId(options.agentId) : undefined;

  const registeredRecords = listAgentRecords();
  const targetRecords = filterAgentId
    ? registeredRecords.filter(
        (rec) =>
          rec.agentId === filterAgentId ||
          (rec.workerModule && rec.workerModule.toLowerCase() === filterAgentId.toLowerCase())
      )
    : registeredRecords;

  const store = loadMetricsStore();
  const cutoffMs = getWindowCutoffMs(window);

  const windowedEvents = store.events.filter((evt) => {
    if (cutoffMs !== null) {
      const ts = Date.parse(evt.timestamp);
      if (Number.isNaN(ts) || ts < cutoffMs) return false;
    }
    if (filterAgentId) {
      return (
        evt.agentId === filterAgentId ||
        evt.workerModule.toLowerCase() === filterAgentId.toLowerCase()
      );
    }
    return true;
  });

  const eventsByAgent = new Map<string, AgentExecutionEvent[]>();
  for (const evt of windowedEvents) {
    const bucket = eventsByAgent.get(evt.agentId) ?? [];
    bucket.push(evt);
    eventsByAgent.set(evt.agentId, bucket);
  }

  const agents: AgentPerformanceSummary[] = targetRecords.map((rec) => {
    const events = eventsByAgent.get(rec.agentId) ?? [];
    const totalRequests = events.length;
    const successCount = events.filter((e) => e.success).length;
    const errorCount = totalRequests - successCount;
    const successRate =
      totalRequests > 0 ? Number(((successCount / totalRequests) * 100).toFixed(1)) : null;
    const firewallPassCount = events.filter((e) => e.firewallPassed !== false).length;
    const firewallFlagCount = totalRequests - firewallPassCount;
    const firewallPassRate =
      totalRequests > 0 ? Number(((firewallPassCount / totalRequests) * 100).toFixed(1)) : null;

    const durations = events.map((e) => e.durationMs).sort((a, b) => a - b);
    const totalDuration = durations.reduce((sum, d) => sum + d, 0);
    const avgLatencyMs = totalRequests > 0 ? Math.round(totalDuration / totalRequests) : 0;
    const p50LatencyMs = computePercentile(durations, 50);
    const p95LatencyMs = computePercentile(durations, 95);
    const minLatencyMs = durations.length > 0 ? durations[0] : 0;
    const maxLatencyMs = durations.length > 0 ? durations[durations.length - 1] : 0;

    const promptTokens = events.reduce((sum, e) => sum + e.promptTokens, 0);
    const completionTokens = events.reduce((sum, e) => sum + e.completionTokens, 0);
    const totalTokens = events.reduce((sum, e) => sum + e.totalTokens, 0);
    const avgTokensPerRequest = totalRequests > 0 ? Math.round(totalTokens / totalRequests) : 0;

    const lastEvent = events.length > 0 ? events[events.length - 1] : null;
    const latencySeries: AgentLatencyPoint[] = events.slice(-14).map((e) => ({
      timestamp: e.timestamp,
      durationMs: e.durationMs,
      success: e.success,
      totalTokens: e.totalTokens,
    }));

    return {
      agentId: rec.agentId,
      workerModule: rec.workerModule ?? rec.agentId,
      agentName: rec.agentName,
      role: rec.role,
      nodeName: rec.workstation.nodeName,
      environment: rec.workstation.environment,
      domainScope: rec.workstation.domainScope,
      domainEndpoint: rec.workstation.domainEndpoint,
      primaryModel: rec.workstation.primaryModel,
      nodeStatus: rec.workstation.status,
      totalRequests,
      successCount,
      errorCount,
      successRate,
      firewallPassCount,
      firewallFlagCount,
      firewallPassRate,
      avgLatencyMs,
      p50LatencyMs,
      p95LatencyMs,
      minLatencyMs,
      maxLatencyMs,
      promptTokens,
      completionTokens,
      totalTokens,
      avgTokensPerRequest,
      lastExecutedAt: lastEvent?.timestamp ?? null,
      lastStatus: lastEvent ? (lastEvent.success ? 'SUCCESS' : 'ERROR') : 'IDLE',
      latencySeries,
    };
  });

  const allDurations = windowedEvents.map((e) => e.durationMs).sort((a, b) => a - b);
  const totalRequests = windowedEvents.length;
  const totalSuccesses = windowedEvents.filter((e) => e.success).length;
  const totalErrors = totalRequests - totalSuccesses;
  const fleetSuccessRate =
    totalRequests > 0 ? Number(((totalSuccesses / totalRequests) * 100).toFixed(1)) : null;
  const totalFirewallPassed = windowedEvents.filter((e) => e.firewallPassed !== false).length;
  const totalFirewallFlags = totalRequests - totalFirewallPassed;
  const fleetFirewallPassRate =
    totalRequests > 0 ? Number(((totalFirewallPassed / totalRequests) * 100).toFixed(1)) : null;

  const avgLatencyMs =
    totalRequests > 0
      ? Math.round(allDurations.reduce((sum, d) => sum + d, 0) / totalRequests)
      : 0;
  const p95LatencyMs = computePercentile(allDurations, 95);

  const totalPromptTokens = windowedEvents.reduce((sum, e) => sum + e.promptTokens, 0);
  const totalCompletionTokens = windowedEvents.reduce((sum, e) => sum + e.completionTokens, 0);
  const totalTokens = windowedEvents.reduce((sum, e) => sum + e.totalTokens, 0);

  const overview: PerformanceOverview = {
    window,
    generatedAt: new Date().toISOString(),
    registeredAgents: targetRecords.length,
    onlineNodes: targetRecords.filter((r) => r.workstation.status === 'ONLINE').length,
    activeAgentsWithRuns: agents.filter((a) => a.totalRequests > 0).length,
    totalRequests,
    totalSuccesses,
    totalErrors,
    fleetSuccessRate,
    fleetFirewallPassRate,
    totalFirewallFlags,
    avgLatencyMs,
    p95LatencyMs,
    totalPromptTokens,
    totalCompletionTokens,
    totalTokens,
  };

  const recentEvents = [...windowedEvents].reverse().slice(0, 40);

  return {
    overview,
    agents,
    recentEvents,
  };
}
