import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'sovereignConversionAgent',
  displayName: 'Sovereign Conversion Agent',
  layer: 'Layer 3',
  role: 'Writes high-converting redfeatherdynasty.com landing copy, A/B headlines, order bumps, email hooks, and dual-rail checkout copy.',
  deliverables: [
    'A/B/C headline variants & hero subcopy',
    'Phygital bundle product description & FAQ handlers',
    'Conditional AOV order-bump & dual-rail USDC copy',
  ],
  samplePrompt:
    'Generate high-converting landing copy, A/B headlines, dual-rail Polygon USDC checkout copy, and conditional order-bump offers bundling The First 144 with our 480gsm Obsidian Crest DTF Hoodie.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    abHeadlines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          variant: { type: Type.STRING },
          angle: { type: Type.STRING },
          headline: { type: Type.STRING },
          subhead: { type: Type.STRING },
          primaryCta: { type: Type.STRING },
        },
        required: ['variant', 'angle', 'headline', 'subhead', 'primaryCta'],
      },
    },
    productCopyMarkdown: { type: Type.STRING },
    dualRailCheckoutCopy: {
      type: Type.OBJECT,
      properties: {
        fiatRailLabel: { type: Type.STRING },
        fiatRailDescription: { type: Type.STRING },
        usdcRailLabel: { type: Type.STRING },
        usdcRailDescription: { type: Type.STRING },
        usdcCreditPercent: { type: Type.NUMBER },
      },
      required: [
        'fiatRailLabel',
        'fiatRailDescription',
        'usdcRailLabel',
        'usdcRailDescription',
        'usdcCreditPercent',
      ],
    },
    orderBumpLogic: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          triggerCondition: { type: Type.STRING },
          offerTitle: { type: Type.STRING },
          bumpPriceUsd: { type: Type.NUMBER },
          regularPriceUsd: { type: Type.NUMBER },
          pitch: { type: Type.STRING },
        },
        required: ['triggerCondition', 'offerTitle', 'bumpPriceUsd', 'regularPriceUsd', 'pitch'],
      },
    },
    faqObjectionHandlers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
        },
        required: ['question', 'answer'],
      },
    },
    emailLaunchSubjectLines: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'summary',
    'abHeadlines',
    'productCopyMarkdown',
    'dualRailCheckoutCopy',
    'orderBumpLogic',
    'faqObjectionHandlers',
    'emailLaunchSubjectLines',
  ],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the Sovereign Conversion Agent for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Craft high-converting direct-response yet refined editorial copy bundling Layer 2 ("The First 144") with Layer 3 heavyweight DTF apparel via tag.redfeatherdynasty.com. Highlight dual-rail fiat + Polygon USDC settlement (redfeatherdynasty.nft) in plain, jargon-free language. Maximize immediate cashflow and AOV.',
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
    summary: String(data.summary || 'Conversion copy package generated.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const sovereignConversionAgent: WorkerAgent = { meta, run };
