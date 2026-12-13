import { createPublicKey, KeyObject, timingSafeEqual, verify } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

export interface VerifiedOperator {
  uid: string;
  email: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    operator?: VerifiedOperator;
  }
}

interface AccessJwk {
  kid: string;
  kty: string;
  use?: string;
  alg?: string;
  [key: string]: unknown;
}

interface AccessClaims {
  aud?: string | string[];
  exp?: number;
  iat?: number;
  iss?: string;
  nbf?: number;
  sub?: string;
  email?: string;
}

let cachedKeys: Map<string, KeyObject> | undefined;
let keysExpireAt = 0;

function accessIssuer(): string | undefined {
  const teamDomain = process.env.CF_ACCESS_TEAM_DOMAIN?.trim().replace(/\/+$/, '');
  if (!teamDomain) return undefined;
  const issuer = teamDomain.startsWith('https://') ? teamDomain : `https://${teamDomain}`;
  const parsed = new URL(issuer);
  if (parsed.protocol !== 'https:') {
    throw new Error('CF_ACCESS_TEAM_DOMAIN must use HTTPS.');
  }
  return parsed.origin;
}

async function getAccessKeys(issuer: string): Promise<Map<string, KeyObject>> {
  if (cachedKeys && keysExpireAt > Date.now()) return cachedKeys;

  const response = await fetch(`${issuer}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error('Unable to retrieve Cloudflare Access signing keys.');
  const data = (await response.json()) as { keys?: AccessJwk[] };
  if (!Array.isArray(data.keys)) throw new Error('Cloudflare Access returned an invalid key set.');

  const keys = new Map<string, KeyObject>();
  for (const jwk of data.keys) {
    if (jwk.kty === 'RSA' && jwk.kid && (!jwk.use || jwk.use === 'sig')) {
      keys.set(jwk.kid, createPublicKey({ key: jwk, format: 'jwk' }));
    }
  }
  if (keys.size === 0) throw new Error('Cloudflare Access returned no usable signing keys.');

  cachedKeys = keys;
  keysExpireAt = Date.now() + 15 * 60 * 1000;
  return keys;
}

async function verifyAccessAssertion(
  token: string,
  assertedEmail: string | undefined
): Promise<VerifiedOperator> {
  const issuer = accessIssuer();
  const audience = process.env.CF_ACCESS_AUD?.trim();
  if (!issuer || !audience) {
    throw new Error('CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD are required for Access JWT validation.');
  }

  const parts = token.split('.');
  if (parts.length !== 3 || token.length > 16_384) {
    throw new Error('Malformed Cloudflare Access assertion.');
  }
  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const claims = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AccessClaims;
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Cloudflare Access assertion signing algorithm.');
  }

  const keys = await getAccessKeys(issuer);
  const key = keys.get(header.kid);
  if (!key) throw new Error('Unknown Cloudflare Access assertion signing key.');

  const signedContent = Buffer.from(`${encodedHeader}.${encodedPayload}`);
  const signature = Buffer.from(encodedSignature, 'base64url');
  if (!verify('RSA-SHA256', signedContent, key, signature)) {
    throw new Error('Invalid Cloudflare Access assertion signature.');
  }

  const now = Math.floor(Date.now() / 1000);
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (
    claims.iss !== issuer ||
    !audiences.includes(audience) ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    (typeof claims.nbf === 'number' && claims.nbf > now) ||
    typeof claims.email !== 'string' ||
    !claims.email.trim() ||
    !assertedEmail ||
    claims.email.toLowerCase() !== assertedEmail.trim().toLowerCase()
  ) {
    throw new Error('Cloudflare Access assertion claims are invalid.');
  }

  return {
    uid: claims.sub?.trim() || 'rfd-sovereign-operator',
    email: claims.email,
  };
}

function matchesAgentSecret(candidate: string | undefined): boolean {
  const expected = process.env.RFD_AGENT_SECRET;
  if (!expected || !candidate) return false;
  const expectedBytes = Buffer.from(expected);
  const candidateBytes = Buffer.from(candidate);
  return (
    expectedBytes.length === candidateBytes.length &&
    timingSafeEqual(expectedBytes, candidateBytes)
  );
}

export async function requireVerifiedOperator(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (req.operator) {
    next();
    return;
  }

  const secretHeader = req.headers['x-rfd-agent-secret'];
  const secret = typeof secretHeader === 'string' ? secretHeader : undefined;
  if (matchesAgentSecret(secret)) {
    req.operator = { uid: 'rfd-sovereign-operator', email: 'command@redfeatherdynasty.com' };
    next();
    return;
  }

  const assertion = req.headers['cf-access-jwt-assertion'];
  const assertedEmail = req.headers['cf-access-authenticated-user-email'];
  if (typeof assertion !== 'string' || typeof assertedEmail !== 'string') {
    res.status(401).json({ ok: false, error: 'Cloudflare Access authentication is required.' });
    return;
  }

  try {
    req.operator = await verifyAccessAssertion(assertion, assertedEmail);
    next();
  } catch (error) {
    console.error(
      '[Access Authentication Error]',
      error instanceof Error ? error.message : String(error)
    );
    res.status(401).json({ ok: false, error: 'Cloudflare Access authentication failed.' });
  }
}
