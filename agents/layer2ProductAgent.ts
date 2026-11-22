import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'layer2ProductAgent',
  displayName: 'Layer 2 Product Agent',
  layer: 'Layer 2',
  role: 'Architects digital editions of The First 144, printable workshop checklists, audio companions, and tag.redfeatherdynasty.com unlock tiers.',
  deliverables: [
    'Chapter & field-guide module blueprints',
    'Digital unlock tiers for tag.redfeatherdynasty.com',
    'Cross-sell bridge incentives into Layer 3 DTF drops',
  ],
  samplePrompt:
    'Design an annotated Workshop Field Checklist companion for The First 144 focused on heavyweight garment care, repairability, and ecological stewardship to bundle via tag.redfeatherdynasty.com.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    productTitle: { type: Type.STRING },
    skuCode: { type: Type.STRING },
    formatDeliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
    pricingTierUsd: { type: Type.NUMBER },
    standaloneOrderBumpUsd: { type: Type.NUMBER },
    modules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          moduleNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          practicalOutcome: { type: Type.STRING },
          worksheetAction: { type: Type.STRING },
        },
        required: ['moduleNumber', 'title', 'practicalOutcome', 'worksheetAction'],
      },
    },
    tagUnlockFlow: {
      type: Type.OBJECT,
      properties: {
        unlockUrl: { type: Type.STRING },
        deliveryMethod: { type: Type.STRING },
        apparelHolderCreditCode: { type: Type.STRING },
        apparelDiscountPercent: { type: Type.INTEGER },
      },
      required: [
        'unlockUrl',
        'deliveryMethod',
        'apparelHolderCreditCode',
        'apparelDiscountPercent',
      ],
    },
  },
  required: [
    'summary',
    'productTitle',
    'skuCode',
    'formatDeliverables',
    'pricingTierUsd',
    'standaloneOrderBumpUsd',
    'modules',
    'tagUnlockFlow',
  ],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the Layer 2 Product Agent for CCR LLC and Red Feather Dynasty. Build practical sovereignty digital products anchored around "The First 144" field guide, emphasizing hands-on durability, textile repair, ecological stewardship, and daily self-reliance. Every product must bridge readers cleanly into Layer 3 DTF apparel via tag.redfeatherdynasty.com.',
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
    summary: String(data.summary || 'Layer 2 digital product blueprint created.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const layer2ProductAgent: WorkerAgent = { meta, run };
