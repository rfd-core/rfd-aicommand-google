export type AgentName =
  | 'dtfVisualDirectorAgent'
  | 'sovereignConversionAgent'
  | 'revenueCoordinatorAgent'
  | 'layer2ProductAgent'
  | 'strategicArchitectAgent'
  | 'web3OpsAgent'
  | 'mediaBroadcastAgent'
  | 'archivesKeeperAgent';

export interface AgentMetadata {
  name: AgentName;
  displayName: string;
  layer: 'Layer 2' | 'Layer 3' | 'Cross-Layer Ops';
  role: string;
  deliverables: string[];
  samplePrompt: string;
}

export interface AgentRunInput {
  prompt: string;
  context?: Record<string, unknown>;
}

export interface AgentTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface NodeInteropEnvelope {
  nodeName: string;
  agentId: string;
  workerModule: string;
  routingTier: string;
  domainScope: string;
  domainEndpoint: string;
  assignedChannels: string[];
  broadcastVersion: number;
  productionCredits: {
    producer: string;
    music: string;
  };
}

export interface AgentExecutionResult<T extends Record<string, unknown> = Record<string, unknown>> {
  agentName: AgentName;
  displayName: string;
  model: string;
  executedAt: string;
  durationMs: number;
  summary: string;
  firewallPassed: boolean;
  firewallFlags: string[];
  tokenUsage?: AgentTokenUsage;
  nodeEnvelope?: NodeInteropEnvelope;
  output: T;
}

export interface WorkerAgent {
  meta: AgentMetadata;
  run: (input: AgentRunInput) => Promise<AgentExecutionResult>;
}

export interface PipelineStepArtifact {
  stepNumber: number;
  agentName: AgentName;
  displayName: string;
  durationMs: number;
  summary: string;
  firewallPassed: boolean;
  nodeEnvelope?: NodeInteropEnvelope;
  output: Record<string, unknown>;
}

export interface PipelineExecutionResult {
  pipelineId: string;
  pipelineName: string;
  executedAt: string;
  totalDurationMs: number;
  summary: string;
  firewallPassed: boolean;
  steps: PipelineStepArtifact[];
  popCustomsPayload: Record<string, unknown>;
  finalRecommendations: string[];
}
