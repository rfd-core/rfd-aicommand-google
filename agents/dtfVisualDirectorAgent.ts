import { Type } from '@google/genai';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export const meta: AgentMetadata = {
  name: 'dtfVisualDirectorAgent',
  displayName: 'DTF Visual Director',
  layer: 'Layer 3',
  role: 'Extracts print-ready Direct-to-Film artwork specs, garment construction tolerances, and PopCustoms production manifests.',
  deliverables: [
    '300 DPI DTF print zone & color palette specs',
    'Heavyweight organic fabric GSM & curing profile',
    'PopCustoms SKU mapping & woven tag placement',
  ],
  samplePrompt:
    'Extract a print-ready DTF artifact for Edition 02: Cedar-Obsidian 480gsm Heavyweight Field Hoodie with crimson crest chest emblem and woven tag.redfeatherdynasty.com hem label.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    artifactId: { type: Type.STRING },
    skuCode: { type: Type.STRING },
    garmentTitle: { type: Type.STRING },
    fabricSpec: {
      type: Type.OBJECT,
      properties: {
        material: { type: Type.STRING },
        gsmWeight: { type: Type.INTEGER },
        colorwayName: { type: Type.STRING },
        primaryHex: { type: Type.STRING },
        accentHex: { type: Type.STRING },
      },
      required: ['material', 'gsmWeight', 'colorwayName', 'primaryHex', 'accentHex'],
    },
    dtfPrintSpec: {
      type: Type.OBJECT,
      properties: {
        inkSystem: { type: Type.STRING },
        dpiResolution: { type: Type.INTEGER },
        cureTemperatureF: { type: Type.INTEGER },
        washCycleRating: { type: Type.STRING },
        printZones: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              zone: { type: Type.STRING },
              dimensionsInches: { type: Type.STRING },
              graphicBrief: { type: Type.STRING },
            },
            required: ['zone', 'dimensionsInches', 'graphicBrief'],
          },
        },
      },
      required: ['inkSystem', 'dpiResolution', 'cureTemperatureF', 'washCycleRating', 'printZones'],
    },
    phygitalTagPlacement: {
      type: Type.OBJECT,
      properties: {
        location: { type: Type.STRING },
        destinationUrl: { type: Type.STRING },
        batchCap: { type: Type.INTEGER },
      },
      required: ['location', 'destinationUrl', 'batchCap'],
    },
    popCustomsSpec: {
      type: Type.OBJECT,
      properties: {
        baseGarmentTemplate: { type: Type.STRING },
        sizeRange: { type: Type.ARRAY, items: { type: Type.STRING } },
        packagingStandard: { type: Type.STRING },
      },
      required: ['baseGarmentTemplate', 'sizeRange', 'packagingStandard'],
    },
  },
  required: [
    'summary',
    'artifactId',
    'skuCode',
    'garmentTitle',
    'fabricSpec',
    'dtfPrintSpec',
    'phygitalTagPlacement',
    'popCustomsSpec',
  ],
};

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: meta.name,
    systemInstruction:
      'You are the DTF Visual Director for CCR LLC and Red Feather Dynasty (Layer 3 Commercial Apparel). Produce concrete, factory-ready Direct-to-Film artwork extraction specs, heavyweight organic cotton parameters (360-480gsm), water-based curing guidelines, tag.redfeatherdynasty.com woven label placement, and PopCustoms manufacturing templates. Always cap limited runs at 144 units unless otherwise specified.',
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
    summary: String(data.summary || 'DTF visual artifact extracted.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: data,
  };
}

export const dtfVisualDirectorAgent: WorkerAgent = { meta, run };
