import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Globe,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  X,
} from 'lucide-react';

export type WorkstationEnvironment =
  | 'RFD_CLOUD_CORE'
  | 'OVH_BAREMETAL'
  | 'WEB3_IPFS_NODE';
export type WorkstationStatus = 'ONLINE' | 'STANDBY' | 'OFFLINE';

export interface WorkstationConfig {
  nodeName: string;
  environment: WorkstationEnvironment;
  domainScope: string;
  assignedChannels: string[];
  domainEndpoint: string;
  primaryModel: string;
  status: WorkstationStatus;
}

export interface RegisteredAgentRecord {
  agentId: string;
  workerModule?: string;
  agentName: string;
  role: string;
  systemInstructions: string;
  defaultSystemInstructions: string;
  instructionsVersion: number;
  instructionsUpdatedAt: string;
  workstation: WorkstationConfig;
  workstationUpdatedAt: string;
  createdAt: string;
}

export interface MasterNodeBroadcast {
  version: number;
  authority: string;
  operator: string;
  verifiedDomains: string[];
  directive: string;
  updatedAt: string;
}

const ENVIRONMENT_OPTIONS: WorkstationEnvironment[] = [
  'RFD_CLOUD_CORE',
  'OVH_BAREMETAL',
  'WEB3_IPFS_NODE',
];

const STATUS_OPTIONS: WorkstationStatus[] = ['ONLINE', 'STANDBY', 'OFFLINE'];
type StatusFilter = 'ALL' | WorkstationStatus;

interface WorkstationDraft {
  nodeName: string;
  environment: WorkstationEnvironment;
  domainScope: string;
  assignedChannelsText: string;
  domainEndpoint: string;
  primaryModel: string;
  status: WorkstationStatus;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function workstationToDraft(ws: WorkstationConfig): WorkstationDraft {
  return {
    nodeName: ws.nodeName,
    environment: ws.environment,
    domainScope: ws.domainScope,
    assignedChannelsText: ws.assignedChannels.join(', '),
    domainEndpoint: ws.domainEndpoint,
    primaryModel: ws.primaryModel,
    status: ws.status,
  };
}

function isWorkstationDirty(draft: WorkstationDraft, saved: WorkstationConfig): boolean {
  const normalizedDraftChannels = draft.assignedChannelsText
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .join(', ');
  const normalizedSavedChannels = saved.assignedChannels.join(', ');
  return (
    draft.nodeName.trim() !== saved.nodeName ||
    draft.environment !== saved.environment ||
    draft.domainScope.trim().toLowerCase() !== saved.domainScope.toLowerCase() ||
    normalizedDraftChannels !== normalizedSavedChannels ||
    draft.domainEndpoint.trim() !== saved.domainEndpoint ||
    draft.primaryModel.trim() !== saved.primaryModel ||
    draft.status !== saved.status
  );
}

export function AgentRegistryPanel() {
  const [agents, setAgents] = useState<RegisteredAgentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Editable instruction drafts keyed by agentId
  const [instructionDrafts, setInstructionDrafts] = useState<Record<string, string>>({});
  const [savingInstructionId, setSavingInstructionId] = useState<string | null>(null);
  const [savedInstructionId, setSavedInstructionId] = useState<string | null>(null);

  // Master Node Broadcast Directive state (applies across all 8 cloud mesh nodes)
  const [masterBroadcast, setMasterBroadcast] = useState<MasterNodeBroadcast | null>(null);
  const [broadcastDraft, setBroadcastDraft] = useState('');
  const [broadcastExpanded, setBroadcastExpanded] = useState(false);
  const [savingBroadcast, setSavingBroadcast] = useState(false);
  const [savedBroadcast, setSavedBroadcast] = useState(false);

  // Editable cloud/domain workstation drafts keyed by agentId
  const [workstationDrafts, setWorkstationDrafts] = useState<Record<string, WorkstationDraft>>({});
  const [savingWorkstationId, setSavingWorkstationId] = useState<string | null>(null);
  const [savedWorkstationId, setSavedWorkstationId] = useState<string | null>(null);

  // Inline "Register New Agent" form state (100% cloud/domain defaults)
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [newAgentId, setNewAgentId] = useState('rfd.worker.');
  const [newAgentName, setNewAgentName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newNodeName, setNewNodeName] = useState('RFD-DOMAIN-HUB-01');
  const [newEnvironment, setNewEnvironment] = useState<WorkstationEnvironment>('RFD_CLOUD_CORE');
  const [newDomainScope, setNewDomainScope] = useState('redfeatherdynasty.com');
  const [newAssignedChannels, setNewAssignedChannels] = useState(
    'layer3-storefront, media-broadcast'
  );
  const [newDomainEndpoint, setNewDomainEndpoint] = useState(
    'https://redfeatherdynasty.com/api/agents'
  );
  const [newModel, setNewModel] = useState('gemini-4-hydrogen');
  const [newStatus, setNewStatus] = useState<WorkstationStatus>('ONLINE');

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

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const headers = getSovereignHeaders();
      const res = await fetch('/api/admin/agents', { credentials: 'include', headers });
      const data = (await res.json()) as {
        ok: boolean;
        agents?: RegisteredAgentRecord[];
        masterBroadcast?: MasterNodeBroadcast;
        error?: string;
      };
      if (!res.ok || !data.ok || !Array.isArray(data.agents)) {
        throw new Error(data.error || 'Failed to load registered workers from /api/admin/agents.');
      }
      setAgents(data.agents);
      if (data.masterBroadcast) {
        setMasterBroadcast(data.masterBroadcast);
        setBroadcastDraft((prev) => (prev ? prev : data.masterBroadcast!.directive));
      }
      setInstructionDrafts((prev) => {
        const next: Record<string, string> = {};
        for (const rec of data.agents!) {
          next[rec.agentId] =
            prev[rec.agentId] !== undefined ? prev[rec.agentId] : rec.systemInstructions;
        }
        return next;
      });
      setWorkstationDrafts((prev) => {
        const next: Record<string, WorkstationDraft> = {};
        for (const rec of data.agents!) {
          next[rec.agentId] = prev[rec.agentId] ?? workstationToDraft(rec.workstation);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getSovereignHeaders]);

  useEffect(() => {
    void fetchAgents();
  }, [fetchAgents]);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agents.filter((agent) => {
      if (statusFilter !== 'ALL' && agent.workstation.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        agent.agentId.toLowerCase().includes(q) ||
        (agent.workerModule ?? '').toLowerCase().includes(q) ||
        agent.agentName.toLowerCase().includes(q) ||
        agent.role.toLowerCase().includes(q) ||
        agent.workstation.nodeName.toLowerCase().includes(q) ||
        agent.workstation.domainScope.toLowerCase().includes(q) ||
        agent.workstation.primaryModel.toLowerCase().includes(q)
      );
    });
  }, [agents, statusFilter, searchQuery]);

  const handleSaveBroadcast = async (resetToDefault = false) => {
    setSavingBroadcast(true);
    setError('');
    try {
      const headers = getSovereignHeaders();
      const res = await fetch('/api/admin/broadcast', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify(
          resetToDefault ? { resetToDefault: true } : { directive: broadcastDraft }
        ),
      });
      const data = (await res.json()) as {
        ok: boolean;
        masterBroadcast?: MasterNodeBroadcast;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.masterBroadcast) {
        throw new Error(data.error || 'Failed to update Master Node Broadcast Directive.');
      }
      setMasterBroadcast(data.masterBroadcast);
      setBroadcastDraft(data.masterBroadcast.directive);
      setSavedBroadcast(true);
      window.setTimeout(() => setSavedBroadcast(false), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingBroadcast(false);
    }
  };

  const handleSaveInstructions = async (
    agent: RegisteredAgentRecord,
    resetToDefault = false
  ) => {
    setSavingInstructionId(agent.agentId);
    setError('');
    try {
      const headers = getSovereignHeaders();
      const body = resetToDefault
        ? { resetToDefault: true }
        : { systemInstructions: instructionDrafts[agent.agentId] ?? agent.systemInstructions };
      const res = await fetch(
        `/api/admin/agents/${encodeURIComponent(agent.agentId)}/instructions`,
        {
          method: 'PUT',
          credentials: 'include',
          headers,
          body: JSON.stringify(body),
        }
      );
      const data = (await res.json()) as {
        ok: boolean;
        agent?: RegisteredAgentRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.agent) {
        throw new Error(data.error || 'Failed to update system instructions.');
      }
      const updated = data.agent;
      setAgents((prev) => prev.map((a) => (a.agentId === updated.agentId ? updated : a)));
      setInstructionDrafts((prev) => ({
        ...prev,
        [updated.agentId]: updated.systemInstructions,
      }));
      setSavedInstructionId(updated.agentId);
      window.setTimeout(() => {
        setSavedInstructionId((prev) => (prev === updated.agentId ? null : prev));
      }, 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingInstructionId(null);
    }
  };

  const handleSaveWorkstation = async (agent: RegisteredAgentRecord) => {
    const draft = workstationDrafts[agent.agentId] ?? workstationToDraft(agent.workstation);
    setSavingWorkstationId(agent.agentId);
    setError('');
    try {
      const headers = getSovereignHeaders();
      const assignedChannels = draft.assignedChannelsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await fetch(
        `/api/admin/agents/${encodeURIComponent(agent.agentId)}/workstation`,
        {
          method: 'PUT',
          credentials: 'include',
          headers,
          body: JSON.stringify({
            workstation: {
              nodeName: draft.nodeName.trim(),
              environment: draft.environment,
              domainScope: draft.domainScope.trim(),
              assignedChannels,
              domainEndpoint: draft.domainEndpoint.trim(),
              primaryModel: draft.primaryModel.trim(),
              status: draft.status,
            },
          }),
        }
      );
      const data = (await res.json()) as {
        ok: boolean;
        agent?: RegisteredAgentRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.agent) {
        throw new Error(data.error || 'Failed to save workstation routing configuration.');
      }
      const updated = data.agent;
      setAgents((prev) => prev.map((a) => (a.agentId === updated.agentId ? updated : a)));
      setWorkstationDrafts((prev) => ({
        ...prev,
        [updated.agentId]: workstationToDraft(updated.workstation),
      }));
      setSavedWorkstationId(updated.agentId);
      window.setTimeout(() => {
        setSavedWorkstationId((prev) => (prev === updated.agentId ? null : prev));
      }, 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingWorkstationId(null);
    }
  };

  const handleRegisterAgent = async (e: FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterBusy(true);
    try {
      const headers = getSovereignHeaders();
      const assignedChannels = newAssignedChannels
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await fetch('/api/admin/agents', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          agentId: newAgentId.trim(),
          agentName: newAgentName.trim(),
          role: newRole.trim(),
          systemInstructions: newInstructions.trim() || undefined,
          workstation: {
            nodeName: newNodeName.trim(),
            environment: newEnvironment,
            domainScope: newDomainScope.trim(),
            assignedChannels,
            domainEndpoint: newDomainEndpoint.trim(),
            primaryModel: newModel.trim(),
            status: newStatus,
          },
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        agent?: RegisteredAgentRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.agent) {
        throw new Error(data.error || 'Failed to register new worker agent.');
      }
      const created = data.agent;
      setAgents((prev) => [...prev, created]);
      setInstructionDrafts((prev) => ({
        ...prev,
        [created.agentId]: created.systemInstructions,
      }));
      setWorkstationDrafts((prev) => ({
        ...prev,
        [created.agentId]: workstationToDraft(created.workstation),
      }));
      setShowRegisterForm(false);
      setNewAgentId('rfd.worker.');
      setNewAgentName('');
      setNewRole('');
      setNewInstructions('');
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : String(err));
    } finally {
      setRegisterBusy(false);
    }
  };

  const onlineCount = agents.filter((a) => a.workstation.status === 'ONLINE').length;

  return (
    <section className="space-y-6" aria-label="Agent Registry and Domain Routing Management Table">
      {/* Toolbar: Search, Status Filter, Refresh & Register */}
      <div className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-sans text-lg font-semibold text-[#161514]">
              Registered Agents &amp; Cloud Domain Routing
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Backed by <span className="font-mono">/api/admin/agents</span> · Routing through{' '}
              <span className="font-mono">https://redfeatherdynasty.com</span> ·{' '}
              <span className="font-mono tabular-nums">{onlineCount}</span> of{' '}
              <span className="font-mono tabular-nums">{agents.length}</span> cloud nodes online
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void fetchAgents()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#44403C] bg-[#F7F5F2] border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRegisterForm((prev) => !prev);
                setRegisterError('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRegisterForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showRegisterForm ? 'Cancel Registration' : 'Register New Agent'}</span>
            </button>
          </div>
        </div>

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
              placeholder="Filter by agent, module, cloud node, domain scope, or model..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F5F2] border border-[#E5E1DA] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md text-xs shrink-0">
            {(['ALL', 'ONLINE', 'STANDBY', 'OFFLINE'] as StatusFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#161514] shadow-xs'
                    : 'text-[#57534E] hover:text-[#161514]'
                }`}
              >
                {status === 'ALL' ? 'All Nodes' : status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Master Node Broadcast Directive Panel */}
      {masterBroadcast && (
        <div className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                <Radio className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" aria-hidden="true" />
                <span className="font-semibold text-[#161514]">
                  Master Node Broadcast Directive
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#9E1B24]">v{masterBroadcast.version}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatTimestamp(masterBroadcast.updatedAt)}
                </span>
              </div>
              <p className="text-xs text-[#57534E]">
                Active across all {agents.length} nodes · Verified cloud mesh:{' '}
                <span className="font-mono text-[#161514]">
                  {masterBroadcast.verifiedDomains.join(' · ')}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBroadcastExpanded((prev) => !prev)}
              className="px-3 py-1.5 text-xs font-semibold text-[#44403C] bg-[#F7F5F2] border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {broadcastExpanded ? 'Hide Directive' : 'View / Edit Broadcast'}
            </button>
          </div>

          {broadcastExpanded && (
            <div className="pt-3 border-t border-[#F0ECE4] space-y-3">
              <textarea
                aria-label="Master Node Broadcast Directive"
                rows={10}
                maxLength={16000}
                value={broadcastDraft}
                onChange={(e) => setBroadcastDraft(e.target.value)}
                className="w-full p-3 font-mono text-xs leading-relaxed text-[#161514] bg-[#F7F5F2] focus:bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24] resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-[#57534E]">
                  {savedBroadcast ? (
                    <span className="text-[#166534] font-semibold">
                      Broadcast v{masterBroadcast.version} propagated to all {agents.length} nodes
                    </span>
                  ) : (
                    <span>
                      Injected automatically into every worker execution alongside per-agent prompts
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingBroadcast}
                    onClick={() => void handleSaveBroadcast(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#161514] bg-white border border-[#D6D3CD] hover:border-[#161514] rounded transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Standard</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      savingBroadcast ||
                      (broadcastDraft.trim() === masterBroadcast.directive.trim() && !savedBroadcast)
                    }
                    onClick={() => void handleSaveBroadcast(false)}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white rounded transition-colors whitespace-nowrap cursor-pointer ${
                      savedBroadcast
                        ? 'bg-[#166534]'
                        : 'bg-[#9E1B24] hover:bg-[#84151D] disabled:bg-[#A8A29E]'
                    }`}
                  >
                    {savingBroadcast ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Broadcasting...</span>
                      </>
                    ) : savedBroadcast ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Broadcast Active</span>
                      </>
                    ) : (
                      <>
                        <Radio className="w-3 h-3" />
                        <span>Broadcast to All Nodes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inline Register New Agent Form */}
      {showRegisterForm && (
        <form
          onSubmit={handleRegisterAgent}
          className="bg-white border border-[#9E1B24]/40 rounded-lg p-6 space-y-5"
        >
          <div className="border-b border-[#E5E1DA] pb-3">
            <h3 className="text-base font-semibold text-[#161514]">
              Register New Subordinate Worker Agent
            </h3>
            <p className="text-xs text-[#57534E]">
              POST /api/admin/agents · Configures system instructions and
              https://redfeatherdynasty.com domain routing
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label htmlFor="new-agent-id" className="block font-medium text-[#44403C] mb-1">
                Agent ID
              </label>
              <input
                id="new-agent-id"
                type="text"
                required
                value={newAgentId}
                onChange={(e) => setNewAgentId(e.target.value)}
                placeholder="rfd.worker.custom_ops"
                className="w-full px-3 py-2 font-mono bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
              />
            </div>
            <div>
              <label htmlFor="new-agent-name" className="block font-medium text-[#44403C] mb-1">
                Agent Display Name
              </label>
              <input
                id="new-agent-name"
                type="text"
                required
                value={newAgentName}
                onChange={(e) => setNewAgentName(e.target.value)}
                placeholder="Edition 02 Fulfillment Worker"
                className="w-full px-3 py-2 bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
              />
            </div>
            <div>
              <label htmlFor="new-agent-role" className="block font-medium text-[#44403C] mb-1">
                Commercial Role
              </label>
              <input
                id="new-agent-role"
                type="text"
                required
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="Describe this worker's role"
                className="w-full px-3 py-2 bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
              />
            </div>
          </div>
          <label className="block text-xs font-medium text-[#44403C]">
            Initial System Instructions
            <textarea
              rows={4}
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              className="mt-1 w-full px-3 py-2 font-mono text-xs bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
            />
          </label>
          {registerError && (
            <p role="alert" className="text-xs font-medium text-[#9E1B24]">
              {registerError}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowRegisterForm(false)}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={registerBusy}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#9E1B24] rounded-md disabled:opacity-60"
            >
              {registerBusy ? 'Registering...' : 'Register Agent'}
            </button>
          </div>
        </form>
      )}

      {registerError && !showRegisterForm && (
        <p role="alert" className="text-xs font-medium text-[#9E1B24]">
          {registerError}
        </p>
      )}
      {error && (
        <div role="alert" className="p-4 bg-[#FDF8F8] border border-[#9E1B24]/30 rounded-lg text-xs text-[#9E1B24]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading && agents.length === 0 ? (
          <p className="text-xs text-[#57534E]">Loading registered agents...</p>
        ) : filteredAgents.map((agent) => (
          <article
            key={agent.agentId}
            className="bg-white border border-[#E5E1DA] rounded-lg p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#161514]">{agent.agentName}</h3>
                <p className="font-mono text-[11px] text-[#9E1B24]">{agent.agentId}</p>
                <p className="text-xs text-[#57534E] mt-1">{agent.role}</p>
              </div>
              <span className="text-xs font-mono text-[#57534E]">
                {agent.workstation.status}
              </span>
            </div>
            <textarea
              aria-label={`System instructions for ${agent.agentName}`}
              rows={4}
              value={instructionDrafts[agent.agentId] ?? agent.systemInstructions}
              onChange={(e) =>
                setInstructionDrafts((prev) => ({ ...prev, [agent.agentId]: e.target.value }))
              }
              className="w-full p-3 font-mono text-xs bg-[#F7F5F2] border border-[#D6D3CD] rounded-md"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingInstructionId === agent.agentId}
                onClick={() => void handleSaveInstructions(agent)}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#161514] rounded-md disabled:opacity-60"
              >
                {savingInstructionId === agent.agentId ? 'Saving...' : 'Save Instructions'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
