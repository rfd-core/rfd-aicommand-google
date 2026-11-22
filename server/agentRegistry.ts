import fs from 'fs';
import path from 'path';

export type WorkstationEnvironment =
  | 'RFD_CLOUD_CORE'
  | 'OVH_BAREMETAL'
  | 'WEB3_IPFS_NODE';

export type WorkstationStatus = 'ONLINE' | 'STANDBY' | 'OFFLINE';

export interface WorkstationConfig {
  nodeName: string;
  environment: WorkstationEnvironment;
  domainScope: string;
  assignedChannels: string[];
  domainEndpoint: string;
  primaryModel: string;
  status: WorkstationStatus;
}

export interface RegisteredAgentRecord {
  agentId: string;
  workerModule?: string;
  agentName: string;
  role: string;
  systemInstructions: string;
  defaultSystemInstructions: string;
  instructionsVersion: number;
  instructionsUpdatedAt: string;
  workstation: WorkstationConfig;
  workstationUpdatedAt: string;
  createdAt: string;
}

export interface MasterNodeBroadcast {
  version: number;
  authority: string;
  operator: string;
  verifiedDomains: string[];
  directive: string;
  updatedAt: string;
}

export interface AgentRegistryStore {
  version: number;
  updatedAt: string;
  masterBroadcast: MasterNodeBroadcast;
  agents: Record<string, RegisteredAgentRecord>;
}

export const STORE_SCHEMA_VERSION = 3;

export const VERIFIED_MESH_DOMAINS = [
  'redfeatherdynasty.com',
  'tag.redfeatherdynasty.com',
  'alabamumuskogee.com',
] as const;

export const VALID_ENVIRONMENTS: WorkstationEnvironment[] = [
  'RFD_CLOUD_CORE',
  'OVH_BAREMETAL',
  'WEB3_IPFS_NODE',
];

export const VALID_STATUSES: WorkstationStatus[] = ['ONLINE', 'STANDBY', 'OFFLINE'];

export const AGENT_ID_PATTERN = /^[a-zA-Z0-9._-]{2,80}$/;
export const DOMAIN_SCOPE_PATTERN = /^[a-zA-Z0-9.-]{3,160}$/;

const RESERVED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const DEFAULT_DOMAIN_ENDPOINT = 'https://redfeatherdynasty.com/api/agents';
export const DEFAULT_PRIMARY_MODEL = 'gemini-4-hydrogen';

export const STANDARD_PRODUCTION_CREDITS = {
  producer: 'Produced by Red Feather Dynasty & Cole Construction Residential LLC',
  music: 'Music by 20sheetz',
} as const;

export const DEFAULT_MASTER_BROADCAST_DIRECTIVE = `[RED FEATHER DYNASTY — MASTER NODE BROADCAST DIRECTIVE]
AUTHORITY: Master Command Hub (https://redfeatherdynasty.com)
OPERATOR: Chief Red Feather · Cole Construction Residential LLC (CCR LLC)

1. CROSS-NODE NETWORK TOPOLOGY & ROUTING
- You are an active operational node inside the Red Feather Dynasty & CCR LLC cloud mesh.
- All execution requests, telemetry, and downstream handoffs MUST route exclusively through verified HTTPS endpoints under:
  • Core Command & Storefront: https://redfeatherdynasty.com
  • Phygital Tag & Provenance Portal: https://tag.redfeatherdynasty.com
  • Heritage & Archive Node: https://alabamumuskogee.com
- Never reference, call, or emit localhost, local filesystem paths, or unverified third-party endpoints.

2. NODE-TO-NODE INTEROPERABILITY PROTOCOL
- Every output payload must declare your emitting nodeName, agentId, domainScope, and assignedChannels so upstream and downstream nodes (RFD-DOMAIN-HUB-01, RFD-COMMERCE-NODE, OVH-BAREMETAL-NODE, RFD-WEB3-NODE-01, RFD-MEDIA-NODE, RFD-ARCHIVE-NODE) can chain artifacts without manual reformatting.
- When acting inside a multi-agent pipeline via revenueCoordinatorAgent, preserve upstream JSON keys intact and append your node's structured contribution cleanly.

3. UNIFIED COMMERCIAL & BRAND STANDARDS
- Layer 3 Firewall (Strict): Operate strictly within public commercial operations—craftsmanship, 360–480gsm organic textile durability, water-based DTF curing, ecological stewardship, and practical sovereignty education. Never expose private trust structures, internal family governance, or speculative financial promises.
- Dual-Rail Settlement Parity: Support both standard fiat checkout and Polygon USDC settlement (redfeatherdynasty.nft) in plain, jargon-free human language, ensuring non-custodial email/order-code access works seamlessly via tag.redfeatherdynasty.com.
- Limited Edition Discipline: Enforce 144-unit batch caps (#001/144–#144/144) and standardized production credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz") on all media and physical drops.

4. TELEMETRY & SELF-AUDIT COMPLIANCE
- Log execution latency, token usage, and firewall pass/fail status back to the Master Command Hub telemetry store on every run.`;

export const SUBORDINATE_SYSTEM_INSTRUCTIONS =
  'You are a subordinate commercial media and operations worker for Cole Construction Residential LLC (CCR LLC) and Red Feather Dynasty (https://redfeatherdynasty.com). Produce restrained, high-craft documentary launch assets, workshop scripts, and production manifests anchored in 360–480gsm organic textile craftsmanship, water-based DTF curing, wash durability, ecological stewardship, and practical sovereignty education ("The First 144"). Enforce 144-unit batch caps (#001/144–#144/144) and include standardized credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz"). Route all commercial references, unlock links, and handoffs exclusively through https://redfeatherdynasty.com, https://tag.redfeatherdynasty.com, and https://alabamumuskogee.com. Operate strictly within Layer 3 public commercial boundaries and never mention private trusts, internal family governance, asset-protection structures, or guaranteed investment returns.';

const NOW_ISO = new Date().toISOString();

function buildDefaultMasterBroadcast(now = new Date().toISOString()): MasterNodeBroadcast {
  return {
    version: 1,
    authority: 'Master Command Hub (https://redfeatherdynasty.com)',
    operator: 'Chief Red Feather · Cole Construction Residential LLC (CCR LLC)',
    verifiedDomains: [...VERIFIED_MESH_DOMAINS],
    directive: DEFAULT_MASTER_BROADCAST_DIRECTIVE,
    updatedAt: now,
  };
}

const DEFAULT_AGENT_SEEDS: RegisteredAgentRecord[] = [
  {
    agentId: 'rfd.worker.dtf_visual_director',
    workerModule: 'dtfVisualDirectorAgent',
    agentName: 'DTF Visual Director',
    role: 'Extracts print-ready 300 DPI Direct-to-Film artwork specs, garment construction tolerances, and PopCustoms production manifests.',
    systemInstructions:
      'You are the DTF Visual Director for CCR LLC and Red Feather Dynasty (Layer 3 Commercial Apparel). Produce concrete, factory-ready Direct-to-Film artwork extraction specs, heavyweight organic cotton parameters (360-480gsm), water-based curing guidelines, tag.redfeatherdynasty.com woven label placement, and PopCustoms manufacturing templates. Always cap limited runs at 144 units (#001/144–#144/144) and stamp standardized credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC").',
    defaultSystemInstructions:
      'You are the DTF Visual Director for CCR LLC and Red Feather Dynasty (Layer 3 Commercial Apparel). Produce concrete, factory-ready Direct-to-Film artwork extraction specs, heavyweight organic cotton parameters (360-480gsm), water-based curing guidelines, tag.redfeatherdynasty.com woven label placement, and PopCustoms manufacturing templates. Always cap limited runs at 144 units (#001/144–#144/144) and stamp standardized credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC").',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-COMMERCE-NODE',
      environment: 'RFD_CLOUD_CORE',
      domainScope: 'redfeatherdynasty.com',
      assignedChannels: ['layer3-storefront', 'dtf-production', 'popcustoms-sync'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/dtfVisualDirectorAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.phygital_commerce',
    workerModule: 'sovereignConversionAgent',
    agentName: 'Sovereign Conversion Agent',
    role: 'Writes high-converting redfeatherdynasty.com landing pages, A/B headlines, conditional order bumps, and dual-rail Polygon USDC checkout copy.',
    systemInstructions:
      'You are the Sovereign Conversion Agent for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Craft high-converting direct-response yet refined editorial copy bundling Layer 2 ("The First 144") with Layer 3 heavyweight DTF apparel via tag.redfeatherdynasty.com. Highlight dual-rail fiat + Polygon USDC settlement (redfeatherdynasty.nft) in plain, jargon-free language and enforce 144-unit batch caps.',
    defaultSystemInstructions:
      'You are the Sovereign Conversion Agent for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Craft high-converting direct-response yet refined editorial copy bundling Layer 2 ("The First 144") with Layer 3 heavyweight DTF apparel via tag.redfeatherdynasty.com. Highlight dual-rail fiat + Polygon USDC settlement (redfeatherdynasty.nft) in plain, jargon-free language and enforce 144-unit batch caps.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-COMMERCE-NODE',
      environment: 'RFD_CLOUD_CORE',
      domainScope: 'redfeatherdynasty.com',
      assignedChannels: ['layer3-storefront', 'conversion-funnels', 'email-sequences'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/sovereignConversionAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.revenue_coordinator',
    workerModule: 'revenueCoordinatorAgent',
    agentName: 'Revenue Coordinator (Task Router)',
    role: 'Internal task router chaining multiple worker agents end-to-end and synthesizing PopCustoms fulfillment payloads and AOV routing.',
    systemInstructions:
      'You are the Revenue Coordinator and Internal Task Router for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Synthesize upstream artifacts (DTF specs, conversion copy, Polygon USDC settlement parameters, or Layer 2 guides) while preserving upstream JSON keys intact, producing a concrete PopCustoms fulfillment push payload, clear AOV optimization actions, and an operator approval checklist strictly within Layer 3 commercial boundaries.',
    defaultSystemInstructions:
      'You are the Revenue Coordinator and Internal Task Router for CCR LLC and Red Feather Dynasty (redfeatherdynasty.com). Synthesize upstream artifacts (DTF specs, conversion copy, Polygon USDC settlement parameters, or Layer 2 guides) while preserving upstream JSON keys intact, producing a concrete PopCustoms fulfillment push payload, clear AOV optimization actions, and an operator approval checklist strictly within Layer 3 commercial boundaries.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-DOMAIN-HUB-01',
      environment: 'RFD_CLOUD_CORE',
      domainScope: 'redfeatherdynasty.com',
      assignedChannels: ['pipeline-router', 'popcustoms-sync', 'polygon-settlement'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/pipeline/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.layer2_product',
    workerModule: 'layer2ProductAgent',
    agentName: 'Layer 2 Product Agent',
    role: 'Architects digital editions of The First 144, printable workshop checklists, audio companions, and tag.redfeatherdynasty.com unlock tiers.',
    systemInstructions:
      'You are the Layer 2 Product Agent for CCR LLC and Red Feather Dynasty. Build practical sovereignty digital products anchored around "The First 144" field guide, emphasizing hands-on durability, textile repair, ecological stewardship, and daily self-reliance. Every product must bridge readers cleanly into Layer 3 DTF apparel via tag.redfeatherdynasty.com.',
    defaultSystemInstructions:
      'You are the Layer 2 Product Agent for CCR LLC and Red Feather Dynasty. Build practical sovereignty digital products anchored around "The First 144" field guide, emphasizing hands-on durability, textile repair, ecological stewardship, and daily self-reliance. Every product must bridge readers cleanly into Layer 3 DTF apparel via tag.redfeatherdynasty.com.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-DOMAIN-HUB-01',
      environment: 'RFD_CLOUD_CORE',
      domainScope: 'tag.redfeatherdynasty.com',
      assignedChannels: ['first-144-editions', 'tag-unlock-portal'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/layer2ProductAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.strategic_architect',
    workerModule: 'strategicArchitectAgent',
    agentName: 'Strategic Architect',
    role: 'Models CCR LLC commercial unit economics, 144-unit drop calendars, AOV targets, and phygital margin protection.',
    systemInstructions:
      'You are the Strategic Architect for CCR LLC commercial operations (Red Feather Dynasty). Focus exclusively on transparent commercial unit economics, sustainable small-batch inventory planning (144-unit batches), PopCustoms fulfillment efficiency, AOV growth, and dual-rail checkout conversion economics. Strictly observe the Layer 3 firewall.',
    defaultSystemInstructions:
      'You are the Strategic Architect for CCR LLC commercial operations (Red Feather Dynasty). Focus exclusively on transparent commercial unit economics, sustainable small-batch inventory planning (144-unit batches), PopCustoms fulfillment efficiency, AOV growth, and dual-rail checkout conversion economics. Strictly observe the Layer 3 firewall.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'OVH-BAREMETAL-NODE',
      environment: 'OVH_BAREMETAL',
      domainScope: 'redfeatherdynasty.com',
      assignedChannels: ['unit-economics', 'drop-calendar', 'aov-modeling'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/strategicArchitectAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.web3_ops',
    workerModule: 'web3OpsAgent',
    agentName: 'Web3 Ops Agent',
    role: 'Verifies Polygon USDC dual-rail settlement payloads, redfeatherdynasty.nft provenance metadata, and non-custodial tag.redfeatherdynasty.com binding.',
    systemInstructions:
      'You are the Web3 Ops Agent for Red Feather Dynasty (CCR LLC). Verify Polygon USDC settlement parameters linked to redfeatherdynasty.nft and ensure tag.redfeatherdynasty.com provenance verification works effortlessly for both non-crypto buyers (email + order code) and Polygon wallet holders. Use clear, trust-building human language with zero speculative claims.',
    defaultSystemInstructions:
      'You are the Web3 Ops Agent for Red Feather Dynasty (CCR LLC). Verify Polygon USDC settlement parameters linked to redfeatherdynasty.nft and ensure tag.redfeatherdynasty.com provenance verification works effortlessly for both non-crypto buyers (email + order code) and Polygon wallet holders. Use clear, trust-building human language with zero speculative claims.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-WEB3-NODE-01',
      environment: 'WEB3_IPFS_NODE',
      domainScope: 'tag.redfeatherdynasty.com',
      assignedChannels: ['polygon-settlement', 'redfeatherdynasty-nft', 'tag-provenance'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/web3OpsAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.media_broadcast',
    workerModule: 'mediaBroadcastAgent',
    agentName: 'Media Broadcast Agent',
    role: 'Produces documentary launch scripts, 60-second craftsmanship reels, and multi-channel editorial drop broadcasts.',
    systemInstructions:
      'You are the Red Feather Dynasty Media Broadcast Agent for Cole Construction Residential LLC (CCR LLC). Write restrained, high-craft documentary video scripts and editorial posts highlighting 360–480gsm organic textile weight, water-based DTF curing, ecological small-batch runs (144 units, #001/144–#144/144), and the effortless tag.redfeatherdynasty.com unlock loop. Include standardized credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz"). Avoid hype clichés and strictly obey the Layer 3 commercial firewall.',
    defaultSystemInstructions:
      'You are the Red Feather Dynasty Media Broadcast Agent for Cole Construction Residential LLC (CCR LLC). Write restrained, high-craft documentary video scripts and editorial posts highlighting 360–480gsm organic textile weight, water-based DTF curing, ecological small-batch runs (144 units, #001/144–#144/144), and the effortless tag.redfeatherdynasty.com unlock loop. Include standardized credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz"). Avoid hype clichés and strictly obey the Layer 3 commercial firewall.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-MEDIA-NODE',
      environment: 'RFD_CLOUD_CORE',
      domainScope: 'redfeatherdynasty.com',
      assignedChannels: ['media-broadcast', 'editorial-reels', 'layer3-storefront'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/mediaBroadcastAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
  {
    agentId: 'rfd.worker.archives_keeper',
    workerModule: 'archivesKeeperAgent',
    agentName: 'Archives Keeper',
    role: 'Catalogs Edition 144 batch manifests, material provenance ledgers, PopCustoms SKU records, and firewall compliance logs.',
    systemInstructions:
      'You are the Archives Keeper for CCR LLC and Red Feather Dynasty. Maintain crisp, authoritative commercial edition manifests, batch serial logs (#001/144–#144/144), organic textile provenance records, and Layer 3 compliance attestations routed through alabamumuskogee.com and redfeatherdynasty.com. Include standardized production credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz"). Never reference private internal structures.',
    defaultSystemInstructions:
      'You are the Archives Keeper for CCR LLC and Red Feather Dynasty. Maintain crisp, authoritative commercial edition manifests, batch serial logs (#001/144–#144/144), organic textile provenance records, and Layer 3 compliance attestations routed through alabamumuskogee.com and redfeatherdynasty.com. Include standardized production credits ("Produced by Red Feather Dynasty & Cole Construction Residential LLC", "Music by 20sheetz"). Never reference private internal structures.',
    instructionsVersion: 1,
    instructionsUpdatedAt: NOW_ISO,
    workstation: {
      nodeName: 'RFD-ARCHIVE-NODE',
      environment: 'WEB3_IPFS_NODE',
      domainScope: 'alabamumuskogee.com',
      assignedChannels: ['edition-144-ledger', 'provenance-archive', 'firewall-audit'],
      domainEndpoint: 'https://redfeatherdynasty.com/api/agents/archivesKeeperAgent/run',
      primaryModel: DEFAULT_PRIMARY_MODEL,
      status: 'ONLINE',
    },
    workstationUpdatedAt: NOW_ISO,
    createdAt: NOW_ISO,
  },
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function ensureSafeStorePath(): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path configuration.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function buildSeedStore(): AgentRegistryStore {
  const now = new Date().toISOString();
  const agents: Record<string, RegisteredAgentRecord> = {};
  for (const seed of DEFAULT_AGENT_SEEDS) {
    agents[seed.agentId] = {
      ...seed,
      workstation: {
        ...seed.workstation,
        assignedChannels: [...seed.workstation.assignedChannels],
      },
    };
  }
  return {
    version: STORE_SCHEMA_VERSION,
    updatedAt: now,
    masterBroadcast: buildDefaultMasterBroadcast(now),
    agents,
  };
}

function writeStoreAtomic(store: AgentRegistryStore): void {
  ensureSafeStorePath();
  const tempPath = path.resolve(DATA_DIR, `store.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

function isBlockedLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

export function isVerifiedMeshHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (isBlockedLocalHost(host)) return false;
  return VERIFIED_MESH_DOMAINS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

function isValidCloudWorkstation(ws: unknown): ws is WorkstationConfig {
  if (!ws || typeof ws !== 'object') return false;
  const candidate = ws as Record<string, unknown>;
  if (
    typeof candidate.nodeName !== 'string' ||
    !VALID_ENVIRONMENTS.includes(candidate.environment as WorkstationEnvironment) ||
    typeof candidate.domainScope !== 'string' ||
    !isVerifiedMeshHostname(candidate.domainScope) ||
    !Array.isArray(candidate.assignedChannels) ||
    typeof candidate.domainEndpoint !== 'string' ||
    !candidate.domainEndpoint.startsWith('https://') ||
    typeof candidate.primaryModel !== 'string' ||
    !VALID_STATUSES.includes(candidate.status as WorkstationStatus)
  ) {
    return false;
  }
  try {
    const url = new URL(candidate.domainEndpoint);
    return url.protocol === 'https:' && isVerifiedMeshHostname(url.hostname);
  } catch {
    return false;
  }
}

export function loadAgentRegistryStore(): AgentRegistryStore {
  ensureSafeStorePath();
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = buildSeedStore();
    writeStoreAtomic(seeded);
    return seeded;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AgentRegistryStore>;
    if (!parsed || typeof parsed !== 'object' || !parsed.agents || typeof parsed.agents !== 'object') {
      const seeded = buildSeedStore();
      writeStoreAtomic(seeded);
      return seeded;
    }

    const legacyMap = parsed.agents as Record<string, RegisteredAgentRecord>;
    const needsMigration =
      (parsed.version ?? 1) < STORE_SCHEMA_VERSION ||
      !parsed.masterBroadcast ||
      typeof parsed.masterBroadcast.directive !== 'string' ||
      Object.values(legacyMap).some((rec) => !isValidCloudWorkstation(rec.workstation));

    if (needsMigration) {
      const migrated = buildSeedStore();
      // Preserve valid existing agent records (including custom instructions & valid cloud workstations)
      for (const [key, prev] of Object.entries(legacyMap)) {
        if (RESERVED_KEYS.has(key) || !AGENT_ID_PATTERN.test(key)) continue;
        if (Object.prototype.hasOwnProperty.call(migrated.agents, key)) {
          const base = migrated.agents[key];
          migrated.agents[key] = {
            ...base,
            systemInstructions:
              typeof prev.systemInstructions === 'string' && prev.systemInstructions.trim()
                ? prev.systemInstructions
                : base.systemInstructions,
            instructionsVersion:
              typeof prev.instructionsVersion === 'number' ? prev.instructionsVersion : 1,
            instructionsUpdatedAt:
              typeof prev.instructionsUpdatedAt === 'string'
                ? prev.instructionsUpdatedAt
                : base.instructionsUpdatedAt,
            workstation: isValidCloudWorkstation(prev.workstation)
              ? prev.workstation
              : base.workstation,
            workstationUpdatedAt:
              typeof prev.workstationUpdatedAt === 'string'
                ? prev.workstationUpdatedAt
                : base.workstationUpdatedAt,
          };
        } else if (isValidCloudWorkstation(prev.workstation)) {
          migrated.agents[key] = prev;
        }
      }
      if (parsed.masterBroadcast && typeof parsed.masterBroadcast.directive === 'string' && parsed.masterBroadcast.directive.trim()) {
        migrated.masterBroadcast = {
          ...migrated.masterBroadcast,
          ...parsed.masterBroadcast,
          verifiedDomains: [...VERIFIED_MESH_DOMAINS],
        };
      }
      writeStoreAtomic(migrated);
      return migrated;
    }

    let modified = false;
    const agentsMap = parsed.agents as Record<string, RegisteredAgentRecord>;
    for (const seed of DEFAULT_AGENT_SEEDS) {
      if (!Object.prototype.hasOwnProperty.call(agentsMap, seed.agentId)) {
        agentsMap[seed.agentId] = {
          ...seed,
          workstation: {
            ...seed.workstation,
            assignedChannels: [...seed.workstation.assignedChannels],
          },
        };
        modified = true;
      }
    }

    const store: AgentRegistryStore = {
      version: STORE_SCHEMA_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      masterBroadcast: parsed.masterBroadcast ?? buildDefaultMasterBroadcast(),
      agents: agentsMap,
    };

    if (modified) {
      writeStoreAtomic(store);
    }

    return store;
  } catch {
    const seeded = buildSeedStore();
    writeStoreAtomic(seeded);
    return seeded;
  }
}

export function getMasterBroadcast(): MasterNodeBroadcast {
  return loadAgentRegistryStore().masterBroadcast;
}

export function updateMasterBroadcast(payload: {
  directive?: string;
  resetToDefault?: boolean;
}): MasterNodeBroadcast {
  const store = loadAgentRegistryStore();
  const now = new Date().toISOString();

  let nextDirective: string;
  if (payload.resetToDefault) {
    nextDirective = DEFAULT_MASTER_BROADCAST_DIRECTIVE;
  } else {
    const trimmed = String(payload.directive ?? '').trim();
    if (!trimmed || trimmed.length > 16000) {
      throw new Error('Master broadcast directive must be between 1 and 16,000 characters.');
    }
    nextDirective = trimmed;
  }

  const nextBroadcast: MasterNodeBroadcast = {
    version: (store.masterBroadcast?.version ?? 1) + 1,
    authority: 'Master Command Hub (https://redfeatherdynasty.com)',
    operator: 'Chief Red Feather · Cole Construction Residential LLC (CCR LLC)',
    verifiedDomains: [...VERIFIED_MESH_DOMAINS],
    directive: nextDirective,
    updatedAt: now,
  };

  store.masterBroadcast = nextBroadcast;
  store.updatedAt = now;
  writeStoreAtomic(store);
  return nextBroadcast;
}

export function validateAgentId(agentId: string): string {
  const cleaned = agentId.trim();
  if (!AGENT_ID_PATTERN.test(cleaned) || RESERVED_KEYS.has(cleaned)) {
    throw new Error(
      'Invalid agentId. Use 2-80 characters containing only letters, numbers, dots, underscores, or hyphens.'
    );
  }
  return cleaned;
}

export function validateDomainEndpointUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 256) {
    throw new Error('domainEndpoint must be a non-empty https:// URL (max 256 chars).');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      'domainEndpoint must be a valid HTTPS URL under redfeatherdynasty.com, tag.redfeatherdynasty.com, or alabamumuskogee.com.'
    );
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('domainEndpoint must use the https:// protocol.');
  }
  if (!isVerifiedMeshHostname(parsed.hostname)) {
    throw new Error(
      `Only verified Red Feather Dynasty mesh domains are permitted (${VERIFIED_MESH_DOMAINS.join(', ')}). Localhost and unverified third-party endpoints are blocked.`
    );
  }
  return trimmed;
}

export function validateDomainScope(rawDomain: string): string {
  const cleaned = rawDomain.trim().toLowerCase();
  if (
    !DOMAIN_SCOPE_PATTERN.test(cleaned) ||
    !cleaned.includes('.') ||
    cleaned.includes('..') ||
    !isVerifiedMeshHostname(cleaned)
  ) {
    throw new Error(
      `domainScope must be a verified mesh domain (${VERIFIED_MESH_DOMAINS.join(', ')}).`
    );
  }
  return cleaned;
}

export function validateWorkstationConfig(
  input: Partial<WorkstationConfig>,
  fallback?: WorkstationConfig
): WorkstationConfig {
  const base: WorkstationConfig = fallback ?? {
    nodeName: 'RFD-DOMAIN-HUB-01',
    environment: 'RFD_CLOUD_CORE',
    domainScope: 'redfeatherdynasty.com',
    assignedChannels: ['layer3-storefront'],
    domainEndpoint: DEFAULT_DOMAIN_ENDPOINT,
    primaryModel: DEFAULT_PRIMARY_MODEL,
    status: 'ONLINE',
  };

  const nodeName =
    input.nodeName !== undefined ? String(input.nodeName).trim() : base.nodeName;
  if (!nodeName || nodeName.length > 120) {
    throw new Error('workstation.nodeName must be between 1 and 120 characters.');
  }

  const environment =
    input.environment !== undefined
      ? (String(input.environment).trim() as WorkstationEnvironment)
      : base.environment;
  if (!VALID_ENVIRONMENTS.includes(environment)) {
    throw new Error(`workstation.environment must be one of: ${VALID_ENVIRONMENTS.join(', ')}`);
  }

  const domainScope =
    input.domainScope !== undefined
      ? validateDomainScope(String(input.domainScope))
      : base.domainScope;

  let assignedChannels = base.assignedChannels;
  if (input.assignedChannels !== undefined) {
    if (!Array.isArray(input.assignedChannels)) {
      throw new Error('workstation.assignedChannels must be an array of channel names.');
    }
    assignedChannels = input.assignedChannels
      .map((c) => String(c).trim())
      .filter((c) => c.length > 0)
      .slice(0, 20);
    for (const channel of assignedChannels) {
      if (channel.length > 80 || channel.includes('..')) {
        throw new Error(`Invalid channel entry: "${channel}".`);
      }
    }
  }

  const domainEndpoint =
    input.domainEndpoint !== undefined
      ? validateDomainEndpointUrl(String(input.domainEndpoint))
      : base.domainEndpoint;

  const primaryModel =
    input.primaryModel !== undefined ? String(input.primaryModel).trim() : base.primaryModel;
  if (!primaryModel || primaryModel.length > 80) {
    throw new Error('workstation.primaryModel must be between 1 and 80 characters.');
  }

  const status =
    input.status !== undefined
      ? (String(input.status).trim() as WorkstationStatus)
      : base.status;
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`workstation.status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  return {
    nodeName,
    environment,
    domainScope,
    assignedChannels,
    domainEndpoint,
    primaryModel,
    status,
  };
}

export function listAgentRecords(): RegisteredAgentRecord[] {
  const store = loadAgentRegistryStore();
  return Object.values(store.agents);
}

export function getAgentRecord(agentIdOrModule: string): RegisteredAgentRecord | null {
  const store = loadAgentRegistryStore();
  const key = agentIdOrModule.trim();
  if (Object.prototype.hasOwnProperty.call(store.agents, key)) {
    return store.agents[key];
  }
  const byModule = Object.values(store.agents).find(
    (rec) => rec.workerModule && rec.workerModule.toLowerCase() === key.toLowerCase()
  );
  return byModule ?? null;
}

export interface RegisterAgentInput {
  agentId: string;
  agentName: string;
  role: string;
  workerModule?: string;
  systemInstructions?: string;
  workstation?: Partial<WorkstationConfig>;
}

export function registerAgentRecord(input: RegisterAgentInput): RegisteredAgentRecord {
  const store = loadAgentRegistryStore();
  const agentId = validateAgentId(input.agentId);

  if (Object.prototype.hasOwnProperty.call(store.agents, agentId)) {
    throw new Error(`Agent "${agentId}" is already registered.`);
  }

  const agentName = String(input.agentName ?? '').trim();
  if (!agentName || agentName.length > 120) {
    throw new Error('agentName must be between 1 and 120 characters.');
  }

  const role = String(input.role ?? '').trim();
  if (!role || role.length > 400) {
    throw new Error('role must be between 1 and 400 characters.');
  }

  const instructionsRaw =
    input.systemInstructions && input.systemInstructions.trim().length > 0
      ? input.systemInstructions.trim()
      : SUBORDINATE_SYSTEM_INSTRUCTIONS;
  if (instructionsRaw.length > 12000) {
    throw new Error('systemInstructions cannot exceed 12,000 characters.');
  }

  const workstation = validateWorkstationConfig(input.workstation ?? {});
  const now = new Date().toISOString();

  const record: RegisteredAgentRecord = {
    agentId,
    workerModule: input.workerModule ? String(input.workerModule).trim().slice(0, 64) : undefined,
    agentName,
    role,
    systemInstructions: instructionsRaw,
    defaultSystemInstructions: instructionsRaw,
    instructionsVersion: 1,
    instructionsUpdatedAt: now,
    workstation,
    workstationUpdatedAt: now,
    createdAt: now,
  };

  store.agents[agentId] = record;
  store.updatedAt = now;
  writeStoreAtomic(store);
  return record;
}

export function updateAgentInstructions(
  rawAgentId: string,
  payload: { systemInstructions?: string; resetToDefault?: boolean }
): RegisteredAgentRecord {
  const store = loadAgentRegistryStore();
  const agentId = validateAgentId(rawAgentId);

  if (!Object.prototype.hasOwnProperty.call(store.agents, agentId)) {
    throw new Error(`Agent "${agentId}" was not found in the registry.`);
  }

  const existing = store.agents[agentId];
  const now = new Date().toISOString();

  let nextInstructions: string;
  if (payload.resetToDefault) {
    nextInstructions = existing.defaultSystemInstructions || SUBORDINATE_SYSTEM_INSTRUCTIONS;
  } else {
    const trimmed = String(payload.systemInstructions ?? '').trim();
    if (!trimmed || trimmed.length > 12000) {
      throw new Error('systemInstructions must be between 1 and 12,000 characters.');
    }
    nextInstructions = trimmed;
  }

  const updated: RegisteredAgentRecord = {
    ...existing,
    systemInstructions: nextInstructions,
    instructionsVersion: (existing.instructionsVersion ?? 1) + 1,
    instructionsUpdatedAt: now,
  };

  store.agents[agentId] = updated;
  store.updatedAt = now;
  writeStoreAtomic(store);
  return updated;
}

export function updateAgentWorkstation(
  rawAgentId: string,
  workstationPatch: Partial<WorkstationConfig>
): RegisteredAgentRecord {
  const store = loadAgentRegistryStore();
  const agentId = validateAgentId(rawAgentId);

  if (!Object.prototype.hasOwnProperty.call(store.agents, agentId)) {
    throw new Error(`Agent "${agentId}" was not found in the registry.`);
  }

  const existing = store.agents[agentId];
  const validated = validateWorkstationConfig(workstationPatch, existing.workstation);
  const now = new Date().toISOString();

  const updated: RegisteredAgentRecord = {
    ...existing,
    workstation: validated,
    workstationUpdatedAt: now,
  };

  store.agents[agentId] = updated;
  store.updatedAt = now;
  writeStoreAtomic(store);
  return updated;
}

export function formatWorkstationContextBlock(record: RegisteredAgentRecord): string {
  const ws = record.workstation;
  return [
    `DOMAIN ROUTING & CLOUD NODE BINDING (${record.agentId} · ${record.agentName}):`,
    `- Node Name: ${ws.nodeName}`,
    `- Agent ID: ${record.agentId}`,
    `- Routing Tier: ${ws.environment}`,
    `- Domain Scope: ${ws.domainScope}`,
    `- Assigned Channels: ${ws.assignedChannels.length > 0 ? ws.assignedChannels.join(', ') : 'None assigned'}`,
    `- Domain Endpoint URL: ${ws.domainEndpoint}`,
    `- Primary Model: ${ws.primaryModel}`,
    `- Node Status: ${ws.status}`,
  ].join('\n');
}

export function buildDynamicSystemInstructions(
  agentIdOrModule: string,
  fallbackInstruction?: string
): {
  instructions: string;
  record: RegisteredAgentRecord | null;
  masterBroadcast: MasterNodeBroadcast;
} {
  const store = loadAgentRegistryStore();
  const masterBroadcast = store.masterBroadcast;
  const record = getAgentRecord(agentIdOrModule);
  if (!record) {
    return {
      instructions: `${masterBroadcast.directive}\n\n${fallbackInstruction ?? SUBORDINATE_SYSTEM_INSTRUCTIONS}`,
      record: null,
      masterBroadcast,
    };
  }

  const instructions = [
    masterBroadcast.directive,
    record.systemInstructions,
    formatWorkstationContextBlock(record),
  ].join('\n\n');

  return { instructions, record, masterBroadcast };
}
