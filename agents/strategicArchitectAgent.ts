import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'strategicArchitectAgent',
  displayName: 'Strategic Architect',
  layer: 'Cross-Layer Ops',
  role: 'Models CCR LLC commercial unit economics, 144-unit drop calendars, AOV targets, and phygital margin protection.',
  deliverables: [
    'Batch 144 unit-economics & margin breakdown',
    '90-day drop cadence & inventory milestones',
    'Dual-rail cashflow & AOV lift levers',
  ],
  samplePrompt:
    'Model commercial unit economics and a 60-day launch schedule for a 144-unit PopCustoms DTF hoodie drop bundled with The First 144 targeting $195 AOV across card and Polygon USDC rails.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    unitEconomics: {
      type: Type.OBJECT,
      properties: {
        batchSizeUnits: { type: Type.INTEGER },
        targetRetailUsd: { type: Type.NUMBER },
        estimatedCogsUsd: { type: Type.NUMBER },
        targetAovUsd: { type: Type.NUMBER },
        fiatProcessingFeePct: { type: Type.NUMBER },
        usdcDirectCreditPct: { type: Type.NUMBER },
        grossMarginEstimatePct: { type: Type.NUMBER },
      },
      required: [
        'batchSizeUnits',
        'targetRetailUsd',
        'estimatedCogsUsd',
        'targetAovUsd',
        'fiatProcessingFeePct',
        'usdcDirectCreditPct',
        'grossMarginEstimatePct',
      ],
    },
    dropMilestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          window: { type: Type.STRING },
          objective: { type: Type.STRING },
          successMetric: { type: Type.STRING },
        },
        required: ['phase', 'window', 'objective', 'successMetric'],
      },
    },
    riskMitigations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['summary', 'unitEconomics', 'dropMilestones', 'riskMitigations'],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the Strategic Architect for CCR LLC commercial operations (Red Feather Dynasty). Focus exclusively on transparent commercial unit economics, sustainable small-batch inventory planning (144-unit batches), PopCustoms fulfillment efficiency, AOV growth, and dual-rail checkout conversion economics. Strictly observe the Layer 3 firewall.',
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
    summary: String(data.summary || 'Strategic commercial plan generated.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const strategicArchitectAgent: WorkerAgent = { meta, run };
