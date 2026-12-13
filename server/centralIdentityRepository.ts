import { createHash } from 'node:crypto';
import type { DocumentDatabase, StoredDocument } from './storage/documentDatabase';

export interface CentralIdentityRecord extends StoredDocument {
  id: string;
  email: string;
  fullName: string;
  role: 'user' | 'admin';
  entitledModules: string[];
  createdAt: string;
  passwordSalt: string;
  passwordHash: string;
  recordType: 'central-user';
}

export class CentralIdentityRepositoryError extends Error {
  constructor(public readonly code: 'EMAIL_IN_USE' | 'USER_NOT_FOUND' | 'INVALID_RECORD', message: string) {
    super(message);
    this.name = 'CentralIdentityRepositoryError';
  }
}

const USERS = 'mevoCentralUsers';
const EMAIL_INDEX = 'mevoCentralUserEmailIndex';
const emailKey = (email: string) => createHash('sha256').update(email.trim().toLowerCase()).digest('hex');

function asUser(value: StoredDocument | null): CentralIdentityRecord | null {
  if (!value || value.recordType !== 'central-user' || typeof value.id !== 'string'
    || typeof value.email !== 'string' || typeof value.fullName !== 'string'
    || (value.role !== 'user' && value.role !== 'admin')
    || !Array.isArray(value.entitledModules) || typeof value.createdAt !== 'string'
    || typeof value.passwordSalt !== 'string' || typeof value.passwordHash !== 'string') {
    return null;
  }
  return value as CentralIdentityRecord;
}

/** Firestore-backed persistence boundary for central identities. Password hashing and session signing stay in the auth service. */
export class CentralIdentityRepository {
  constructor(private readonly db: DocumentDatabase) {}

  async getById(userId: string): Promise<CentralIdentityRecord | null> {
    return asUser(await this.db.get(USERS, userId));
  }

  async getByEmail(email: string): Promise<CentralIdentityRecord | null> {
    const index = await this.db.get(EMAIL_INDEX, emailKey(email));
    if (!index || typeof index.userId !== 'string') return null;
    return this.getById(index.userId);
  }

  async create(user: CentralIdentityRecord): Promise<CentralIdentityRecord> {
    if (!user.id || !user.email || user.recordType !== 'central-user') {
      throw new CentralIdentityRepositoryError('INVALID_RECORD', 'A valid central identity record is required.');
    }
    const normalizedEmail = user.email.trim().toLowerCase();
    return this.db.runTransaction(async (tx) => {
      const key = emailKey(normalizedEmail);
      const existing = await tx.get(EMAIL_INDEX, key);
      if (existing) throw new CentralIdentityRepositoryError('EMAIL_IN_USE', 'An account with this email address already exists.');
      tx.create(USERS, user.id, { ...user, email: normalizedEmail });
      tx.create(EMAIL_INDEX, key, { userId: user.id, email: normalizedEmail });
      return { ...user, email: normalizedEmail };
    });
  }

  async list(limit = 500): Promise<CentralIdentityRecord[]> {
    const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 1000);
    const records = await this.db.queryByField(USERS, 'recordType', 'central-user', safeLimit);
    return records.map(asUser).filter((user): user is CentralIdentityRecord => user !== null);
  }

  async update(userId: string, patch: Partial<Pick<CentralIdentityRecord, 'role' | 'entitledModules' | 'fullName' | 'passwordSalt' | 'passwordHash'>>): Promise<CentralIdentityRecord> {
    return this.db.runTransaction(async (tx) => {
      const current = asUser(await tx.get(USERS, userId));
      if (!current) throw new CentralIdentityRepositoryError('USER_NOT_FOUND', 'Customer account not found.');
      const updated: CentralIdentityRecord = { ...current, ...patch, id: current.id, email: current.email, recordType: 'central-user' };
      tx.set(USERS, userId, updated);
      return updated;
    });
  }

  /** Atomically creates or promotes the configured administrator, preserving an existing account's credentials. */
  async ensureAdministrator(email: string, createRecord: () => CentralIdentityRecord): Promise<CentralIdentityRecord> {
    const normalizedEmail = email.trim().toLowerCase();
    return this.db.runTransaction(async (tx) => {
      const key = emailKey(normalizedEmail);
      const index = await tx.get(EMAIL_INDEX, key);
      if (index && typeof index.userId === 'string') {
        const existing = asUser(await tx.get(USERS, index.userId));
        if (!existing) throw new CentralIdentityRepositoryError('INVALID_RECORD', 'Administrator email index points to a missing account.');
        if (existing.role === 'admin') return existing;
        const promoted: CentralIdentityRecord = { ...existing, role: 'admin' };
        tx.set(USERS, existing.id, promoted);
        return promoted;
      }
      const created = createRecord();
      if (created.email.trim().toLowerCase() !== normalizedEmail || created.recordType !== 'central-user') {
        throw new CentralIdentityRepositoryError('INVALID_RECORD', 'Administrator bootstrap record does not match the configured email.');
      }
      tx.create(USERS, created.id, { ...created, email: normalizedEmail, role: 'admin' });
      tx.create(EMAIL_INDEX, key, { userId: created.id, email: normalizedEmail });
      return { ...created, email: normalizedEmail, role: 'admin' };
    });
  }
}
