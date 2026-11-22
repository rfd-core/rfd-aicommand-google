import { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

export interface VerifiedOperator {
  uid: string;
  email: string;
  emailVerified: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    operator?: VerifiedOperator;
  }
}

let cachedApiKey: string | null = null;

function getFirebaseWebApiKey(): string {
  if (cachedApiKey) return cachedApiKey;
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (!parsed.apiKey) {
    throw new Error('Firebase web API key is missing in firebase-applet-config.json.');
  }
  cachedApiKey = parsed.apiKey;
  return cachedApiKey;
}

interface TokenCacheEntry {
  operator: VerifiedOperator;
  expiresAt: number;
}

const tokenCache = new Map<string, TokenCacheEntry>();

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedOperator> {
  const now = Date.now();
  const cached = tokenCache.get(idToken);
  if (cached && cached.expiresAt > now) {
    return cached.operator;
  }

  const apiKey = getFirebaseWebApiKey();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!res.ok) {
    throw new Error('Invalid or expired Firebase authentication token.');
  }

  const data = (await res.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };

  const account = data.users?.[0];
  if (!account?.localId || !account.email) {
    throw new Error('Firebase user record could not be verified.');
  }
  if (!account.emailVerified) {
    throw new Error('A verified Google email address is required for admin operations.');
  }

  const operator: VerifiedOperator = {
    uid: account.localId,
    email: account.email,
    emailVerified: Boolean(account.emailVerified),
  };

  // Cache briefly (2 minutes) to minimize redundant network lookups during active console sessions
  tokenCache.set(idToken, { operator, expiresAt: now + 120_000 });
  if (tokenCache.size > 200) {
    const oldestKey = tokenCache.keys().next().value;
    if (oldestKey) tokenCache.delete(oldestKey);
  }

  return operator;
}

export async function requireVerifiedOperator(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        ok: false,
        error: 'Authentication required. Sign in with Google in the Command Console.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 4096) {
      res.status(401).json({
        ok: false,
        error: 'Malformed Authorization bearer token.',
      });
      return;
    }

    const operator = await verifyFirebaseIdToken(token);
    req.operator = operator;
    next();
  } catch (err) {
    res.status(401).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unauthorized admin request.',
    });
  }
}
