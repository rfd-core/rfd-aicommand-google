import { GoogleGenAI, Schema } from '@google/genai';
import { recordAgentExecutionMetric } from '../server/agentMetrics.ts';
import {
  buildDynamicSystemInstructions,
  STANDARD_PRODUCTION_CREDITS,
} from '../server/agentRegistry.ts';
import { NodeInteropEnvelope } from './types';

export const DEFAULT_AGENT_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Configure it in Settings > Secrets.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

const FIREWALL_PATTERNS = [
  /private\s+trust/gi,
  /family\s+governance/gi,
  /asset[- ]protection/gi,
  /guaranteed\s+(investment\s+)?return/gi,
  /tax\s+shelter/gi,
  /dynasty\s+trust/gi,
  /wealth\s+shield/gi,
];

export function auditLayer3Firewall(payload: unknown): {
  passed: boolean;
  flags: string[];
} {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const flags: string[] = [];
  for (const pattern of FIREWALL_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) {
      flags.push(...matches);
    }
  }
  return {
    passed: flags.length === 0,
    flags: Array.from(new Set(flags)),
  };
}

export const LAYER3_COMMERCIAL_MANDATE = `
STRICT LAYER 3 COMMERCIAL FIREWALL & MESH PROTOCOL:
- You operate strictly within public commercial operations for Cole Construction Residential LLC (CCR LLC) and Red Feather Dynasty (https://redfeatherdynasty.com).
- Route all references and downstream handoffs exclusively through verified HTTPS endpoints under https://redfeatherdynasty.com, https://tag.redfeatherdynasty.com, and https://alabamumuskogee.com. Never reference localhost, local filesystem paths, or unverified third-party domains.
- NEVER mention private trusts, internal family governance, asset-protection structures, tax shelters, or guaranteed investment returns.
- Anchor all positioning on 360–480gsm organic textile craftsmanship, water-based DTF curing, wash durability, ecological stewardship, verifiable provenance (redfeatherdynasty.nft / tag.redfeatherdynasty.com), and practical sovereignty education ("The First 144").
- Enforce 144-unit limited edition batch caps (#001/144–#144/144) and standardized production credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz") on all media and physical drops.
- Explain dual-rail checkout (standard Visa/Apple Pay + Polygon USDC via redfeatherdynasty.nft) in plain, trust-building human language without jargon, ensuring non-custodial email/order-code access via tag.redfeatherdynasty.com.
`;

interface StructuredCallOptions {
  agentKey?: string;
  systemInstruction: string;
  prompt: string;
  context?: Record<string, unknown>;
  responseSchema: Schema;
  model?: string;
}

interface OllamaChatResponse {
  message?: { content?: string };
  prompt_eval_count?: number;
  eval_count?: number;
}

export async function generateStructuredAgentJson<T extends Record<string, unknown>>(
  options: StructuredCallOptions
): Promise<{
  data: T;
  model: string;
  durationMs: number;
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  nodeEnvelope?: NodeInteropEnvelope;
  domainRouting?: {
    nodeName: string;
    domainScope: string;
    domainEndpoint: string;
    assignedChannels: string[];
  };
}> {
  let effectiveInstruction = options.systemInstruction;
  let effectiveModel = options.model ?? DEFAULT_AGENT_MODEL;
  let nodeEnvelope: NodeInteropEnvelope | undefined;
  let domainRouting:
    | {
        nodeName: string;
        domainScope: string;
        domainEndpoint: string;
        assignedChannels: string[];
      }
    | undefined;

  if (options.agentKey) {
    const dynamic = buildDynamicSystemInstructions(options.agentKey, options.systemInstruction);
    effectiveInstruction = dynamic.instructions;
    if (dynamic.record) {
      const ws = dynamic.record.workstation;
      domainRouting = {
        nodeName: ws.nodeName,
        domainScope: ws.domainScope,
        domainEndpoint: ws.domainEndpoint,
        assignedChannels: ws.assignedChannels,
      };
      nodeEnvelope = {
        nodeName: ws.nodeName,
        agentId: dynamic.record.agentId,
        workerModule: dynamic.record.workerModule ?? options.agentKey,
        routingTier: ws.environment,
        domainScope: ws.domainScope,
        domainEndpoint: ws.domainEndpoint,
        assignedChannels: [...ws.assignedChannels],
        broadcastVersion: dynamic.masterBroadcast.version,
        productionCredits: {
          producer: STANDARD_PRODUCTION_CREDITS.producer,
          music: STANDARD_PRODUCTION_CREDITS.music,
        },
      };
      if (ws.primaryModel.trim()) {
        effectiveModel = ws.primaryModel.trim();
      }
    }
  }

  const configuredOllamaModel = process.env.OLLAMA_MODEL?.trim();
  const ollamaModel = configuredOllamaModel
    ? configuredOllamaModel
    : effectiveModel.startsWith('ollama:')
      ? effectiveModel.slice('ollama:'.length)
      : effectiveModel.startsWith('gemini-')
        ? undefined
        : effectiveModel;
  if (ollamaModel) effectiveModel = ollamaModel;
  const ollamaUrl =
    process.env.OLLAMA_URL?.trim() || 'http://127.0.0.1:11434/api/chat';

  const startedAt = Date.now();

  const mergedContext: Record<string, unknown> = {
    ...(options.context ?? {}),
    ...(domainRouting ? { domainRouting } : {}),
    ...(nodeEnvelope ? { emittingNode: nodeEnvelope } : {}),
  };

  const contextBlock =
    Object.keys(mergedContext).length > 0
      ? `\n\nUPSTREAM PIPELINE & CLOUD MESH ROUTING CONTEXT (JSON):\n${JSON.stringify(mergedContext, null, 2)}`
      : '';

  const fullContents = `${options.prompt}${contextBlock}`;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let rawText: string;
      let promptTokens = 0;
      let completionTokens = 0;
      let totalTokens = 0;

      if (ollamaModel) {
        const response = await fetch(ollamaUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: ollamaModel,
            format: 'json',
            stream: false,
            messages: [
              {
                role: 'system',
                content: `${effectiveInstruction}\n\n${LAYER3_COMMERCIAL_MANDATE}\nReturn JSON matching this schema: ${JSON.stringify(options.responseSchema)}`,
              },
              { role: 'user', content: fullContents },
            ],
          }),
        });
        if (!response.ok) {
          throw new Error(`Ollama request failed with status ${response.status}.`);
        }
        const result = (await response.json()) as OllamaChatResponse;
        rawText = (result.message?.content ?? '').trim();
        promptTokens =
          typeof result.prompt_eval_count === 'number' ? result.prompt_eval_count : 0;
        completionTokens = typeof result.eval_count === 'number' ? result.eval_count : 0;
        totalTokens = promptTokens + completionTokens;
      } else {
        const response = await getGeminiClient().models.generateContent({
          model: effectiveModel,
          contents: fullContents,
          config: {
            systemInstruction: `${effectiveInstruction}\n\n${LAYER3_COMMERCIAL_MANDATE}`,
            responseMimeType: 'application/json',
            responseSchema: options.responseSchema,
          },
        });
        rawText = (response.text ?? '').trim();
        const usage = response.usageMetadata;
        promptTokens =
          typeof usage?.promptTokenCount === 'number' ? usage.promptTokenCount : 0;
        completionTokens =
          typeof usage?.candidatesTokenCount === 'number' ? usage.candidatesTokenCount : 0;
        totalTokens =
          typeof usage?.totalTokenCount === 'number'
            ? usage.totalTokenCount
            : promptTokens + completionTokens;
      }

      if (!rawText) {
        throw new Error('Model returned an empty structured JSON response.');
      }

      const parsed = JSON.parse(rawText) as T;
      const durationMs = Date.now() - startedAt;
      const firewall = auditLayer3Firewall(parsed);

      if (options.agentKey) {
        recordAgentExecutionMetric({
          agentKey: options.agentKey,
          model: effectiveModel,
          durationMs,
          success: true,
          firewallPassed: firewall.passed,
          firewallFlags: firewall.flags,
          promptTokens,
          completionTokens,
          totalTokens,
        });
      }

      // Attach canonical node interoperability metadata onto every structured output payload
      const enrichedData: T = nodeEnvelope
        ? ({
            ...parsed,
            nodeName: nodeEnvelope.nodeName,
            agentId: nodeEnvelope.agentId,
            domainScope: nodeEnvelope.domainScope,
            assignedChannels: nodeEnvelope.assignedChannels,
            nodeEnvelope,
          } as T)
        : parsed;

      return {
        data: enrichedData,
        model: effectiveModel,
        durationMs,
        tokenUsage: {
          promptTokens,
          completionTokens,
          totalTokens,
        },
        nodeEnvelope,
        domainRouting,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    }
  }

  const errorMessage =
    lastError instanceof Error
      ? lastError.message
      : `Structured model execution failed: ${String(lastError)}`;

  if (options.agentKey) {
    recordAgentExecutionMetric({
      agentKey: options.agentKey,
      model: effectiveModel,
      durationMs: Date.now() - startedAt,
      success: false,
      firewallPassed: false,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      errorMessage,
    });
  }

  throw lastError instanceof Error ? lastError : new Error(errorMessage);
}
