import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';
import type { User, UserRole } from '../src/types.ts';

const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || FALLBACK_SECRET;
}

interface TokenPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

export function signSessionToken(uid: string, role: UserRole): string {
  const payload: TokenPayload = {
    uid,
    role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(providedSig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!payload.uid || !payload.role || typeof payload.exp !== 'number') {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export interface DbUserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: UserRole;
  organization_name: string;
  organization_type: string;
  address: string;
  city: string;
  registration_doc_number: string | null;
  verification_status: 'PENDING' | 'APPROVED' | 'REJECTED';
  verification_notes: string | null;
  account_status: 'ACTIVE' | 'SUSPENDED';
  created_at: string;
}

export function mapUserRow(row: DbUserRow): Omit<User, 'password'> {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    organizationName: row.organization_name,
    organizationType: row.organization_type,
    address: row.address,
    city: row.city,
    registrationDocNumber: row.registration_doc_number ?? undefined,
    verificationStatus: row.verification_status,
    verificationNotes: row.verification_notes ?? undefined,
    accountStatus: row.account_status,
    createdAt: row.created_at,
  };
}

export interface AuthenticatedRequest extends Request {
  authUser?: Omit<User, 'password'>;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(payload.uid) as DbUserRow | undefined;

  if (!row) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  if (row.account_status === 'SUSPENDED') {
    res.status(403).json({ error: 'Account suspended by platform administrator.' });
    return;
  }

  req.authUser = mapUserRow(row);
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}
