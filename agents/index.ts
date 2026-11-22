import { archivesKeeperAgent } from './archivesKeeperAgent';
import { dtfVisualDirectorAgent } from './dtfVisualDirectorAgent';
import { layer2ProductAgent } from './layer2ProductAgent';
import { mediaBroadcastAgent } from './mediaBroadcastAgent';
import {
  executeRevenuePipeline,
  PIPELINE_PRESETS,
  revenueCoordinatorAgent,
} from './revenueCoordinatorAgent';
import { sovereignConversionAgent } from './sovereignConversionAgent';
import { strategicArchitectAgent } from './strategicArchitectAgent';
import {
  AgentExecutionResult,
  AgentMetadata,
  AgentName,
  AgentRunInput,
  PipelineExecutionResult,
  WorkerAgent,
} from './types';
import { web3OpsAgent } from './web3OpsAgent';

export const AGENT_REGISTRY: Record<AgentName, WorkerAgent> = {
  dtfVisualDirectorAgent,
  sovereignConversionAgent,
  revenueCoordinatorAgent,
  layer2ProductAgent,
  strategicArchitectAgent,
  web3OpsAgent,
  mediaBroadcastAgent,
  archivesKeeperAgent,
};

const ALIAS_MAP: Record<string, AgentName> = {
  dtfvisualdirectoragent: 'dtfVisualDirectorAgent',
  'dtf-visual-director': 'dtfVisualDirectorAgent',
  sovereignconversionagent: 'sovereignConversionAgent',
  'sovereign-conversion': 'sovereignConversionAgent',
  revenuecoordinatoragent: 'revenueCoordinatorAgent',
  'revenue-coordinator': 'revenueCoordinatorAgent',
  layer2productagent: 'layer2ProductAgent',
  'layer2-product': 'layer2ProductAgent',
  strategicarchitectagent: 'strategicArchitectAgent',
  'strategic-architect': 'strategicArchitectAgent',
  web3opsagent: 'web3OpsAgent',
  'web3-ops': 'web3OpsAgent',
  mediabroadcastagent: 'mediaBroadcastAgent',
  'media-broadcast': 'mediaBroadcastAgent',
  archiveskeeperagent: 'archivesKeeperAgent',
  'archives-keeper': 'archivesKeeperAgent',
};

export function resolveAgentName(rawName: string): AgentName | null {
  const cleaned = rawName.trim().replace(/\.ts$/i, '').toLowerCase();
  return ALIAS_MAP[cleaned] ?? null;
}

export function listRegisteredAgents(): AgentMetadata[] {
  return Object.values(AGENT_REGISTRY).map((worker) => worker.meta);
}

export async function runAgentByName(
  rawAgentName: string,
  input: AgentRunInput
): Promise<AgentExecutionResult> {
  const resolved = resolveAgentName(rawAgentName);
  if (!resolved) {
    throw new Error(
      `Unknown agent "${rawAgentName}". Registered agents: ${Object.keys(AGENT_REGISTRY).join(', ')}`
    );
  }
  const result = await AGENT_REGISTRY[resolved].run(input);
  if (!result.nodeEnvelope && result.output && typeof result.output.nodeEnvelope === 'object') {
    return {
      ...result,
      nodeEnvelope: result.output.nodeEnvelope as AgentExecutionResult['nodeEnvelope'],
    };
  }
  return result;
}

export async function runRevenuePipeline(options: {
  prompt: string;
  pipelineId?: string;
  customSteps?: AgentName[];
}): Promise<PipelineExecutionResult> {
  return executeRevenuePipeline(AGENT_REGISTRY, options);
}

export {
  buildSubordinateSystemInstructions,
  createMediaBroadcastRouter,
  SUBORDINATE_SYSTEM_INSTRUCTIONS,
  triggerMediaPackage,
} from './mediaBroadcastAgent';
export { PIPELINE_PRESETS };
export * from './types';
