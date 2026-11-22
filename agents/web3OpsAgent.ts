import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'web3OpsAgent',
  displayName: 'Web3 Ops Agent',
  layer: 'Cross-Layer Ops',
  role: 'Verifies Polygon USDC dual-rail settlement payloads, redfeatherdynasty.nft provenance metadata, and non-custodial tag.redfeatherdynasty.com binding.',
  deliverables: [
    'Polygon USDC settlement & 5% credit calculation',
    'ERC-1155 / provenance metadata schema for redfeatherdynasty.nft',
    'Non-custodial email fallback & tag verification checks',
  ],
  samplePrompt:
    'Verify Polygon USDC settlement configuration, 5% ecological credit math, and redfeatherdynasty.nft batch provenance metadata for a 144-unit DTF hoodie launch.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    settlementVerification: {
      type: Type.OBJECT,
      properties: {
        network: { type: Type.STRING },
        tokenSymbol: { type: Type.STRING },
        domainReceiver: { type: Type.STRING },
        fiatPriceUsd: { type: Type.NUMBER },
        usdcDirectCreditPct: { type: Type.NUMBER },
        usdcSettlementAmount: { type: Type.NUMBER },
        buyerPlainLanguageSummary: { type: Type.STRING },
      },
      required: [
        'network',
        'tokenSymbol',
        'domainReceiver',
        'fiatPriceUsd',
        'usdcDirectCreditPct',
        'usdcSettlementAmount',
        'buyerPlainLanguageSummary',
      ],
    },
    provenanceMetadata: {
      type: Type.OBJECT,
      properties: {
        collectionNamespace: { type: Type.STRING },
        tagResolverBaseUrl: { type: Type.STRING },
        batchRange: { type: Type.STRING },
        nonCustodialFallbackEnabled: { type: Type.BOOLEAN },
        attributes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              traitType: { type: Type.STRING },
              value: { type: Type.STRING },
            },
            required: ['traitType', 'value'],
          },
        },
      },
      required: [
        'collectionNamespace',
        'tagResolverBaseUrl',
        'batchRange',
        'nonCustodialFallbackEnabled',
        'attributes',
      ],
    },
    securityChecks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          checkName: { type: Type.STRING },
          status: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['checkName', 'status', 'notes'],
      },
    },
  },
  required: ['summary', 'settlementVerification', 'provenanceMetadata', 'securityChecks'],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the Web3 Ops Agent for Red Feather Dynasty (CCR LLC). Verify Polygon USDC settlement parameters linked to redfeatherdynasty.nft and ensure tag.redfeatherdynasty.com provenance verification works effortlessly for both non-crypto buyers (email + order code) and Polygon wallet holders. Use clear, trust-building human language with zero speculative claims.',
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
    summary: String(data.summary || 'Polygon USDC and provenance checks verified.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const web3OpsAgent: WorkerAgent = { meta, run };
