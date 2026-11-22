import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'archivesKeeperAgent',
  displayName: 'Archives Keeper',
  layer: 'Cross-Layer Ops',
  role: 'Catalogs Edition 144 batch manifests, material provenance ledgers, PopCustoms SKU records, and firewall compliance logs.',
  deliverables: [
    'Edition batch catalog ID & serial range (#001-#144)',
    'Material & ecological stewardship provenance record',
    'Layer 3 firewall audit attestation & archive tags',
  ],
  samplePrompt:
    'Generate a formal CCR LLC Edition 01 archive ledger entry for SKU RFD-L3-HD01 (Obsidian Crest 480gsm Hoodie) covering serials #001/144 to #144/144 and tag.redfeatherdynasty.com binding.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    archiveRecordId: { type: Type.STRING },
    editionLabel: { type: Type.STRING },
    skuReference: { type: Type.STRING },
    serialRange: { type: Type.STRING },
    provenanceManifest: {
      type: Type.OBJECT,
      properties: {
        issuerEntity: { type: Type.STRING },
        textileOriginSpec: { type: Type.STRING },
        printingStandard: { type: Type.STRING },
        packagingStandard: { type: Type.STRING },
        tagPortalUrl: { type: Type.STRING },
        nftNamespace: { type: Type.STRING },
      },
      required: [
        'issuerEntity',
        'textileOriginSpec',
        'printingStandard',
        'packagingStandard',
        'tagPortalUrl',
        'nftNamespace',
      ],
    },
    complianceChecklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterion: { type: Type.STRING },
          status: { type: Type.STRING },
          verificationNote: { type: Type.STRING },
        },
        required: ['criterion', 'status', 'verificationNote'],
      },
    },
    archiveKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'summary',
    'archiveRecordId',
    'editionLabel',
    'skuReference',
    'serialRange',
    'provenanceManifest',
    'complianceChecklist',
    'archiveKeywords',
  ],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the Archives Keeper for CCR LLC and Red Feather Dynasty. Maintain crisp, authoritative commercial edition manifests, batch serial logs (#001/144–#144/144), organic textile provenance records, and Layer 3 compliance attestations. Never reference private internal structures.',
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
    summary: String(data.summary || 'Archive provenance record cataloged.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const archivesKeeperAgent: WorkerAgent = { meta, run };
