import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  AgentName,
  createMediaBroadcastRouter,
  listRegisteredAgents,
  PIPELINE_PRESETS,
  resolveAgentName,
  runAgentByName,
  runRevenuePipeline,
} from './agents/index.ts';
import { loadMetricsStore } from './server/agentMetrics.ts';
import { loadAgentRegistryStore } from './server/agentRegistry.ts';
import { requireVerifiedOperator } from './server/accessMiddleware.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Ensure data/store.json and data/metrics.json are initialized on boot
  loadAgentRegistryStore();
  loadMetricsStore();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));
  app.use('/api', requireVerifiedOperator);

  // 1. Mount Media Broadcast & Admin Workstation/Instruction Router
  // Exposes: GET /api/manifest, POST /api/media/trigger, GET/POST /api/admin/agents,
  // PUT /api/admin/agents/:agentId/instructions, PUT /api/admin/agents/:agentId/workstation
  app.use(createMediaBroadcastRouter());

  // 2. Agent Discovery Endpoint
  app.get('/api/agents', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      agents: listRegisteredAgents(),
      pipelines: PIPELINE_PRESETS,
    });
  });

  // 3. Revenue Coordinator Multi-Agent Chained Pipeline Router (Authenticated)
  app.post(
    '/api/agents/pipeline/run',
    requireVerifiedOperator,
    async (req: Request, res: Response) => {
      try {
        const { prompt, pipelineId, customSteps } = req.body as {
          prompt?: string;
          pipelineId?: string;
          customSteps?: string[];
        };

        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          res.status(400).json({
            ok: false,
            error: 'A non-empty directive "prompt" string is required to execute the pipeline.',
          });
          return;
        }

        let resolvedCustomSteps: AgentName[] | undefined;
        if (Array.isArray(customSteps) && customSteps.length > 0) {
          resolvedCustomSteps = [];
          for (const step of customSteps) {
            const resolved = resolveAgentName(String(step));
            if (!resolved) {
              res.status(400).json({
                ok: false,
                error: `Invalid agent name "${step}" in customSteps.`,
              });
              return;
            }
            resolvedCustomSteps.push(resolved);
          }
        }

        const result = await runRevenuePipeline({
          prompt: prompt.trim(),
          pipelineId,
          customSteps: resolvedCustomSteps,
        });

        res.json({
          ok: true,
          pipeline: result,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[RevenuePipeline Error]', message);
        res.status(500).json({
          ok: false,
          error: message,
        });
      }
    }
  );

  // 4. Unified Single Worker Agent Execution Router (Authenticated)
  app.post(
    '/api/agents/:agentName/run',
    requireVerifiedOperator,
    async (req: Request, res: Response) => {
      try {
        const rawAgentName = req.params.agentName;
        const resolved = resolveAgentName(rawAgentName);
        if (!resolved) {
          res.status(404).json({
            ok: false,
            error: `Agent "${rawAgentName}" is not registered.`,
            availableAgents: listRegisteredAgents().map((a) => a.name),
          });
          return;
        }

        const { prompt, context } = req.body as {
          prompt?: string;
          context?: Record<string, unknown>;
        };

        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          res.status(400).json({
            ok: false,
            error: 'Request body must include a non-empty "prompt" string.',
          });
          return;
        }

        const result = await runAgentByName(resolved, {
          prompt: prompt.trim(),
          context: context && typeof context === 'object' ? context : undefined,
        });

        res.json({
          ok: true,
          result,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[Agent Router Error: ${req.params.agentName}]`, message);
        res.status(500).json({
          ok: false,
          error: message,
        });
      }
    }
  );

  // 5. Mount Vite dev middlewares in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Red Feather Dynasty Master dApp server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Red Feather Dynasty server:', err);
  process.exit(1);
});
