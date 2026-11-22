import { Type } from '@google/genai';
import express, { Request, Response, Router } from 'express';
import {
  getAgentPerformanceReport,
  validateMetricsWindow,
} from '../server/agentMetrics.ts';
import {
  buildDynamicSystemInstructions,
  getAgentRecord,
  getMasterBroadcast,
  listAgentRecords,
  registerAgentRecord,
  RegisteredAgentRecord,
  SUBORDINATE_SYSTEM_INSTRUCTIONS,
  updateAgentInstructions,
  updateAgentWorkstation,
  updateMasterBroadcast,
  VERIFIED_MESH_DOMAINS,
  WorkstationConfig,
} from '../server/agentRegistry.ts';
import { requireVerifiedOperator } from '../server/firebaseAuthMiddleware.ts';
import { auditLayer3Firewall, generateStructuredAgentJson } from './geminiClient';
import { AgentExecutionResult, AgentMetadata, AgentRunInput, WorkerAgent } from './types';

export { SUBORDINATE_SYSTEM_INSTRUCTIONS };

export const DEFAULT_MEDIA_AGENT_ID = 'rfd.worker.media_broadcast';

export const meta: AgentMetadata = {
  name: 'mediaBroadcastAgent',
  displayName: 'Media Broadcast Agent',
  layer: 'Layer 3',
  role: 'Produces documentary launch scripts, short-form craftsmanship reels, and multi-channel editorial drop announcements.',
  deliverables: [
    '60-second workshop craftsmanship video script',
    'Social launch thread & editorial captions',
    'Shot list highlighting fabric weight & hem tag scan',
  ],
  samplePrompt:
    'Create a 60-second documentary launch script and 5-post editorial thread showcasing the 480gsm Obsidian Crest DTF Hoodie and scanning the sewn-in tag.redfeatherdynasty.com label.',
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    campaignTitle: { type: Type.STRING },
    videoScript60s: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          timecode: { type: Type.STRING },
          visualShot: { type: Type.STRING },
          voiceover: { type: Type.STRING },
        },
        required: ['timecode', 'visualShot', 'voiceover'],
      },
    },
    editorialThread: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    callToActionUrl: { type: Type.STRING },
    channelDistributionNotes: { type: Type.STRING },
  },
  required: [
    'summary',
    'campaignTitle',
    'videoScript60s',
    'editorialThread',
    'callToActionUrl',
    'channelDistributionNotes',
  ],
};

export function buildSubordinateSystemInstructions(
  agentId: string = DEFAULT_MEDIA_AGENT_ID
): {
  agentId: string;
  instructions: string;
  record: RegisteredAgentRecord | null;
} {
  const { instructions, record } = buildDynamicSystemInstructions(
    agentId,
    SUBORDINATE_SYSTEM_INSTRUCTIONS
  );
  return {
    agentId: record?.agentId ?? agentId,
    instructions,
    record,
  };
}

export async function run(input: AgentRunInput): Promise<AgentExecutionResult> {
  const targetAgentId =
    typeof input.context?.agentId === 'string' && input.context.agentId.trim()
      ? input.context.agentId.trim()
      : DEFAULT_MEDIA_AGENT_ID;

  const { instructions, record } = buildSubordinateSystemInstructions(targetAgentId);

  const { data, model, durationMs } = await generateStructuredAgentJson<Record<string, unknown>>({
    agentKey: targetAgentId,
    systemInstruction: instructions,
    prompt: input.prompt,
    context: {
      ...(input.context ?? {}),
      boundAgentId: record?.agentId ?? targetAgentId,
      domainEndpoint: record?.workstation.domainEndpoint ?? 'https://redfeatherdynasty.com/api/agents',
      domainScope: record?.workstation.domainScope ?? 'redfeatherdynasty.com',
      assignedChannels: record?.workstation.assignedChannels ?? ['media-broadcast'],
    },
    responseSchema,
  });

  const firewall = auditLayer3Firewall(data);

  return {
    agentName: meta.name,
    displayName: record?.agentName ?? meta.displayName,
    model,
    executedAt: new Date().toISOString(),
    durationMs,
    summary: String(data.summary || 'Media broadcast package generated.'),
    firewallPassed: firewall.passed,
    firewallFlags: firewall.flags,
    output: {
      ...data,
      boundAgentId: record?.agentId ?? targetAgentId,
      domainRouting: record
        ? {
            nodeName: record.workstation.nodeName,
            environment: record.workstation.environment,
            domainScope: record.workstation.domainScope,
            assignedChannels: record.workstation.assignedChannels,
            domainEndpoint: record.workstation.domainEndpoint,
          }
        : null,
    },
  };
}

export interface MediaTriggerPayload {
  action?: 'GENERATE_MEDIA' | 'ADMIN_UPDATE';
  agentId?: string;
  prompt?: string;
  context?: Record<string, unknown>;
  adminUpdate?: {
    operation?: 'register' | 'update_instructions' | 'update_workstation' | 'update_both';
    agentId: string;
    agentName?: string;
    role?: string;
    workerModule?: string;
    systemInstructions?: string;
    resetToDefault?: boolean;
    workstation?: Partial<WorkstationConfig>;
  };
}

export interface MediaTriggerResult {
  action: 'GENERATE_MEDIA' | 'ADMIN_UPDATE';
  agentId: string;
  agentRecord?: RegisteredAgentRecord | null;
  execution?: AgentExecutionResult;
}

export async function triggerMediaPackage(
  payload: MediaTriggerPayload
): Promise<MediaTriggerResult> {
  const action = payload.action ?? 'GENERATE_MEDIA';

  if (action === 'ADMIN_UPDATE') {
    const update = payload.adminUpdate;
    if (!update || !update.agentId) {
      throw new Error('ADMIN_UPDATE requires an adminUpdate object with a valid agentId.');
    }

    const op = update.operation ?? 'update_both';
    let updatedRecord: RegisteredAgentRecord;

    if (op === 'register') {
      updatedRecord = registerAgentRecord({
        agentId: update.agentId,
        agentName: update.agentName ?? update.agentId,
        role: update.role ?? 'Subordinate Red Feather Dynasty worker agent.',
        workerModule: update.workerModule,
        systemInstructions: update.systemInstructions,
        workstation: update.workstation,
      });
    } else if (op === 'update_instructions') {
      updatedRecord = updateAgentInstructions(update.agentId, {
        systemInstructions: update.systemInstructions,
        resetToDefault: update.resetToDefault,
      });
    } else if (op === 'update_workstation') {
      updatedRecord = updateAgentWorkstation(update.agentId, update.workstation ?? {});
    } else {
      let current = getAgentRecord(update.agentId);
      if (!current) {
        current = registerAgentRecord({
          agentId: update.agentId,
          agentName: update.agentName ?? update.agentId,
          role: update.role ?? 'Subordinate Red Feather Dynasty worker agent.',
          workerModule: update.workerModule,
          systemInstructions: update.systemInstructions,
          workstation: update.workstation,
        });
      } else {
        if (update.systemInstructions !== undefined || update.resetToDefault) {
          current = updateAgentInstructions(update.agentId, {
            systemInstructions: update.systemInstructions,
            resetToDefault: update.resetToDefault,
          });
        }
        if (update.workstation) {
          current = updateAgentWorkstation(update.agentId, update.workstation);
        }
      }
      updatedRecord = current;
    }

    return {
      action: 'ADMIN_UPDATE',
      agentId: updatedRecord.agentId,
      agentRecord: updatedRecord,
    };
  }

  const targetAgentId = payload.agentId?.trim() || DEFAULT_MEDIA_AGENT_ID;
  const prompt =
    payload.prompt && payload.prompt.trim().length > 0
      ? payload.prompt.trim()
      : meta.samplePrompt;

  const execution = await run({
    prompt,
    context: {
      ...(payload.context ?? {}),
      agentId: targetAgentId,
    },
  });

  return {
    action: 'GENERATE_MEDIA',
    agentId: targetAgentId,
    agentRecord: getAgentRecord(targetAgentId),
    execution,
  };
}

export function createMediaBroadcastRouter(): Router {
  const router = express.Router();

  // Public service manifest
  router.get('/api/manifest', (_req: Request, res: Response) => {
    const records = listAgentRecords();
    const broadcast = getMasterBroadcast();
    res.json({
      ok: true,
      service: 'Red Feather Dynasty Master dApp & Subordinate Worker Hub',
      organization: 'Cole Construction Residential LLC (CCR LLC)',
      layer: 'Layer 3 Commercial Operations',
      registeredAgentCount: records.length,
      verifiedMeshDomains: [...VERIFIED_MESH_DOMAINS],
      masterBroadcastVersion: broadcast.version,
      endpoints: {
        manifest: 'GET /api/manifest',
        agentsDiscovery: 'GET /api/agents',
        singleAgentRun: 'POST /api/agents/:agentName/run',
        revenuePipelineRun: 'POST /api/agents/pipeline/run',
        mediaTrigger: 'POST /api/media/trigger',
        adminListAgents: 'GET /api/admin/agents',
        adminRegisterAgent: 'POST /api/admin/agents',
        adminUpdateInstructions: 'PUT /api/admin/agents/:agentId/instructions',
        adminUpdateWorkstation: 'PUT /api/admin/agents/:agentId/workstation',
        adminBroadcast: 'GET / PUT /api/admin/broadcast',
        adminMetrics: 'GET /api/admin/metrics',
      },
    });
  });

  // Master trigger endpoint supporting GENERATE_MEDIA and ADMIN_UPDATE
  router.post(
    '/api/media/trigger',
    requireVerifiedOperator,
    async (req: Request, res: Response) => {
      try {
        const result = await triggerMediaPackage(req.body as MediaTriggerPayload);
        res.json({ ok: true, ...result });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        res.status(400).json({ ok: false, error: message });
      }
    }
  );

  // Admin REST API: List all registered agents + active master node broadcast
  router.get('/api/admin/agents', requireVerifiedOperator, (_req: Request, res: Response) => {
    try {
      const agents = listAgentRecords();
      const masterBroadcast = getMasterBroadcast();
      res.json({
        ok: true,
        agents,
        masterBroadcast,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: message });
    }
  });

  // Admin REST API: Read Master Node Broadcast Directive
  router.get('/api/admin/broadcast', requireVerifiedOperator, (_req: Request, res: Response) => {
    try {
      res.json({
        ok: true,
        masterBroadcast: getMasterBroadcast(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: message });
    }
  });

  // Admin REST API: Update or reset Master Node Broadcast Directive across all nodes
  router.put('/api/admin/broadcast', requireVerifiedOperator, (req: Request, res: Response) => {
    try {
      const body = req.body as {
        directive?: string;
        resetToDefault?: boolean;
      };
      const masterBroadcast = updateMasterBroadcast({
        directive: body.directive,
        resetToDefault: Boolean(body.resetToDefault),
      });
      res.json({
        ok: true,
        masterBroadcast,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ ok: false, error: message });
    }
  });

  // Admin REST API: Register a new subordinate agent
  router.post('/api/admin/agents', requireVerifiedOperator, (req: Request, res: Response) => {
    try {
      const body = req.body as {
        agentId?: string;
        agentName?: string;
        role?: string;
        workerModule?: string;
        systemInstructions?: string;
        workstation?: Partial<WorkstationConfig>;
      };

      const record = registerAgentRecord({
        agentId: String(body.agentId ?? ''),
        agentName: String(body.agentName ?? ''),
        role: String(body.role ?? ''),
        workerModule: body.workerModule,
        systemInstructions: body.systemInstructions,
        workstation: body.workstation,
      });

      res.status(201).json({
        ok: true,
        agent: record,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ ok: false, error: message });
    }
  });

  // Admin REST API: Update or reset an agent's system instructions
  router.put(
    '/api/admin/agents/:agentId/instructions',
    requireVerifiedOperator,
    (req: Request, res: Response) => {
      try {
        const body = req.body as {
          systemInstructions?: string;
          resetToDefault?: boolean;
        };

        const record = updateAgentInstructions(req.params.agentId, {
          systemInstructions: body.systemInstructions,
          resetToDefault: Boolean(body.resetToDefault),
        });

        res.json({
          ok: true,
          agent: record,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const statusCode = message.includes('not found') ? 404 : 400;
        res.status(statusCode).json({ ok: false, error: message });
      }
    }
  );

  // Admin REST API: Assign or update an agent's workstation binding
  router.put(
    '/api/admin/agents/:agentId/workstation',
    requireVerifiedOperator,
    (req: Request, res: Response) => {
      try {
        const body = req.body as {
          workstation?: Partial<WorkstationConfig>;
        } & Partial<WorkstationConfig>;

        const patch: Partial<WorkstationConfig> =
          body.workstation && typeof body.workstation === 'object' ? body.workstation : body;

        const record = updateAgentWorkstation(req.params.agentId, patch);

        res.json({
          ok: true,
          agent: record,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const statusCode = message.includes('not found') ? 404 : 400;
        res.status(statusCode).json({ ok: false, error: message });
      }
    }
  );

  // Admin REST API: Aggregated request latency, success rate, and token usage metrics
  router.get('/api/admin/metrics', requireVerifiedOperator, (req: Request, res: Response) => {
    try {
      const rawWindow = typeof req.query.window === 'string' ? req.query.window : undefined;
      const rawAgentId = typeof req.query.agentId === 'string' ? req.query.agentId : undefined;
      const window = validateMetricsWindow(rawWindow);
      const report = getAgentPerformanceReport({
        window,
        agentId: rawAgentId,
      });

      res.json({
        ok: true,
        ...report,
        operator: req.operator
          ? {
              uid: req.operator.uid,
              email: req.operator.email,
            }
          : null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ ok: false, error: message });
    }
  });

  return router;
}

export const mediaBroadcastAgent: WorkerAgent = { meta, run };
