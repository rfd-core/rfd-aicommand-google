import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import {
  AgentExecutionResult,
  AgentMetadata,
  AgentName,
  AgentRunInput,
  PipelineExecutionResult,
  PipelineStepArtifact,
  WorkerAgent,
} from './types';

export const meta: AgentMetadata = {
  name: 'revenueCoordinatorAgent',
  displayName: 'Revenue Coordinator (Task Router)',
  layer: 'Cross-Layer Ops',
  role: 'Internal task router chaining multiple worker agents end-to-end and synthesizing PopCustoms fulfillment payloads, AOV routing, and dispatch checks.',
  deliverables: [
    'Multi-agent task chain execution & handoff synthesis',
    'PopCustoms production & fulfillment push payload',
    'Dual-rail cashflow & AOV conversion checklist',
  ],
  samplePrompt:
    'Synthesize a PopCustoms production push manifest and AOV bundle routing plan for our 480gsm Obsidian Crest DTF Hoodie + The First 144 launch across card and Polygon USDC checkout.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    routingDecision: { type: Type.STRING },
    recommendedAgentSequence: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    popCustomsPushPayload: {
      type: Type.OBJECT,
      properties: {
        endpointTarget: { type: Type.STRING },
        skuCode: { type: Type.STRING },
        productName: { type: Type.STRING },
        garmentBase: { type: Type.STRING },
        dtfPrintZoneSummary: { type: Type.STRING },
        batchQuantityCap: { type: Type.INTEGER },
        unitRetailUsd: { type: Type.NUMBER },
        usdcDirectPrice: { type: Type.NUMBER },
        tagRedirectUrl: { type: Type.STRING },
        packagingNotes: { type: Type.STRING },
        dispatchStatus: { type: Type.STRING },
      },
      required: [
        'endpointTarget',
        'skuCode',
        'productName',
        'garmentBase',
        'dtfPrintZoneSummary',
        'batchQuantityCap',
        'unitRetailUsd',
        'usdcDirectPrice',
        'tagRedirectUrl',
        'packagingNotes',
        'dispatchStatus',
      ],
    },
    aovOptimizationActions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    operatorApprovalChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'summary',
    'routingDecision',
    'recommendedAgentSequence',
    'popCustomsPushPayload',
    'aovOptimizationActions',
    'operatorApprovalChecklist',
  ],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs, tokenUsage, nodeEnvelope } =
    await generateStructuredAgentJson<Record<string, unknown>>({
      agentKey: meta.name,
      systemInstruction:
        'You are the Revenue Coordinator and Internal Task Router for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Synthesize upstream artifacts (DTF specs, conversion copy, Polygon USDC settlement parameters, or Layer 2 guides) while preserving upstream JSON keys intact, producing a concrete PopCustoms fulfillment push payload, clear AOV optimization actions, and an operator approval checklist. Keep all copy strictly within Layer 3 commercial boundaries.',
      prompt: input.prompt,
      context: input.context,
      responseSchema,
    });

  const firewall = auditLayer3Firewall(data);

  return {
    agentName: meta.name,
    displayName: meta.displayName,
    model,
    executedAt: new Date().toISOString(),
    durationMs,
    summary: String(data.summary || 'Revenue coordination & PopCustoms payload synthesized.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    tokenUsage,
    nodeEnvelope,
    output: data,
  };
}

export const revenueCoordinatorAgent: WorkerAgent = { meta, run };

export interface PipelinePreset {
  id: string;
  name: string;
  description: string;
  steps: AgentName[];
  defaultPrompt: string;
}

export const PIPELINE_PRESETS: PipelinePreset[] = [
  {
    id: 'dtf-to-popcustoms',
    name: 'DTF Artifact -> Copy -> Polygon USDC -> PopCustoms Push',
    description:
      'End-to-end Layer 3 launch chain: extracts DTF visual specs, drafts conversion copy & order bumps, verifies Polygon USDC / redfeatherdynasty.nft settlement, and prepares the PopCustoms fulfillment push payload.',
    steps: [
      'dtfVisualDirectorAgent',
      'sovereignConversionAgent',
      'web3OpsAgent',
      'revenueCoordinatorAgent',
    ],
    defaultPrompt:
      'Launch Edition 02: 480gsm Cedar-Obsidian Organic DTF Hoodie with crimson feather crest, bundled with The First 144 via tag.redfeatherdynasty.com and dual-rail Polygon USDC settlement, ready for PopCustoms fulfillment.',
  },
  {
    id: 'book-to-broadcast',
    name: 'Layer 2 Guide -> Conversion Copy -> Broadcast -> Archive',
    description:
      'Architects a new Layer 2 companion guide, builds funnel copy, drafts a 60s workshop launch reel, and records the edition manifest.',
    steps: [
      'layer2ProductAgent',
      'sovereignConversionAgent',
      'mediaBroadcastAgent',
      'archivesKeeperAgent',
    ],
    defaultPrompt:
      'Create a Layer 2 Field Care & Practical Sovereignty Companion to The First 144 with 20% holder credit into Layer 3 hoodies, full launch copy, 60-second broadcast script, and edition archive record.',
  },
  {
    id: 'drop-economics-chain',
    name: 'Unit Economics -> DTF Specs -> Web3 Ops -> Revenue Router',
    description:
      'Models 144-unit drop margins, locks garment DTF specs, verifies Polygon settlement, and outputs the final PopCustoms push manifest.',
    steps: [
      'strategicArchitectAgent',
      'dtfVisualDirectorAgent',
      'web3OpsAgent',
      'revenueCoordinatorAgent',
    ],
    defaultPrompt:
      'Design and validate a 144-unit Steward Utility Twill Overshirt drop targeting $185 AOV with PopCustoms fulfillment and Polygon USDC direct settlement.',
  },
];

export async function executeRevenuePipeline(
  registry: Record<AgentName, WorkerAgent>,
  options: {
    prompt: string;
    pipelineId?: string;
    customSteps?: AgentName[];
  }
): Promise<PipelineExecutionResult> {
  const startedAt = Date.now();
  const preset =
    PIPELINE_PRESETS.find((p) => p.id === options.pipelineId) || PIPELINE_PRESETS[0];

  const stepsToRun: AgentName[] =
    options.customSteps && options.customSteps.length > 0
      ? options.customSteps.filter((name) => Boolean(registry[name]))
      : preset.steps;

  if (stepsToRun.length === 0) {
    throw new Error('No valid worker agents were supplied for the revenue pipeline.');
  }

  const artifacts: PipelineStepArtifact[] = [];
  const upstreamArtifacts: Record<string, Record<string, unknown>> = {};
  const nodeHandoffTrail: Array<{
    stepNumber: number;
    nodeName: string;
    agentId: string;
    domainScope: string;
    assignedChannels: string[];
  }> = [];

  const accumulatedContext: Record<string, unknown> = {
    originalDirective: options.prompt,
    pipelineName: options.customSteps?.length ? 'Custom Revenue Coordinator Chain' : preset.name,
    upstreamArtifacts,
    nodeHandoffTrail,
  };

  for (let i = 0; i < stepsToRun.length; i++) {
    const agentName = stepsToRun[i];
    const worker = registry[agentName];
    const stepPrompt =
      i === 0
        ? options.prompt
        : `Continue the Red Feather Dynasty chained pipeline for directive: "${options.prompt}". Preserve all upstream node JSON keys intact from context and append your node's structured deliverables cleanly.`;

    const result = await worker.run({
      prompt: stepPrompt,
      context: accumulatedContext,
    });

    const resolvedEnvelope =
      result.nodeEnvelope ??
      (result.output && typeof result.output.nodeEnvelope === 'object'
        ? (result.output.nodeEnvelope as PipelineStepArtifact['nodeEnvelope'])
        : undefined);

    artifacts.push({
      stepNumber: i + 1,
      agentName: result.agentName,
      displayName: result.displayName,
      durationMs: result.durationMs,
      summary: result.summary,
      firewallPassed: result.firewallPassed,
      nodeEnvelope: resolvedEnvelope,
      output: result.output,
    });

    const stepKey = `step_${i + 1}_${agentName}`;
    upstreamArtifacts[stepKey] = result.output;
    accumulatedContext[stepKey] = result.output;

    if (resolvedEnvelope) {
      nodeHandoffTrail.push({
        stepNumber: i + 1,
        nodeName: resolvedEnvelope.nodeName,
        agentId: resolvedEnvelope.agentId,
        domainScope: resolvedEnvelope.domainScope,
        assignedChannels: resolvedEnvelope.assignedChannels,
      });
    }
  }

  const coordinatorStep = [...artifacts]
    .reverse()
    .find((step) => step.agentName === 'revenueCoordinatorAgent');

  const popCustomsPayload =
    coordinatorStep &&
    typeof coordinatorStep.output.popCustomsPushPayload === 'object' &&
    coordinatorStep.output.popCustomsPushPayload !== null
      ? (coordinatorStep.output.popCustomsPushPayload as Record<string, unknown>)
      : {
          endpointTarget: 'PopCustoms Fulfillment API (Draft Ready for Approval)',
          dispatchStatus: 'awaiting_operator_approval',
          chainedStepsCompleted: artifacts.map((a) => a.agentName),
        };

  const finalRecommendations =
    coordinatorStep && Array.isArray(coordinatorStep.output.aovOptimizationActions)
      ? coordinatorStep.output.aovOptimizationActions.map(String)
      : artifacts.map((a) => `${a.displayName}: ${a.summary}`);

  const allFirewallPassed = artifacts.every((a) => a.firewallPassed);

  return {
    pipelineId: options.customSteps?.length ? 'custom-chain' : preset.id,
    pipelineName: options.customSteps?.length ? 'Custom Revenue Coordinator Chain' : preset.name,
    executedAt: new Date().toISOString(),
    totalDurationMs: Date.now() - startedAt,
    summary: `Completed ${artifacts.length}-stage chain (${artifacts.map((a) => a.displayName).join(' -> ')}).`,
    firewallPassed: allFirewallPassed,
    steps: artifacts,
    popCustomsPayload,
    finalRecommendations,
  };
}
