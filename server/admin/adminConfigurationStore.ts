import { randomUUID } from 'node:crypto';
import type { DocumentDatabase, StoredDocument } from '../storage/documentDatabase';
import {
  ADMIN_CONFIGURATION_REGISTER,
  getAdminConfiguration,
  type AdminConfigurationDefinition,
  type AdminRole,
} from '../../src/admin/adminConfigurationRegistry';

const VALUES = 'mevoAdminConfigurationValues';
const AUDIT = 'mevoAdminConfigurationAudit';

export interface AdminConfigurationValue extends StoredDocument {
  configurationId: string;
  value: unknown;
  revision: number;
  updatedAt: string;
  updatedBy: string;
  updatedByRole: AdminRole;
}

export interface AdminConfigurationAuditRecord extends StoredDocument {
  id: string;
  configurationId: string;
  previousValue: unknown;
  nextValue: unknown;
  revision: number;
  actorId: string;
  actorRole: AdminRole;
  changedAt: string;
}

export class AdminConfigurationStoreError extends Error {
  constructor(public readonly code: 'UNKNOWN_CONFIGURATION' | 'FORBIDDEN' | 'INVALID_VALUE' | 'REVISION_CONFLICT', message: string) {
    super(message);
    this.name = 'AdminConfigurationStoreError';
  }
}

function validValue(definition: AdminConfigurationDefinition, value: unknown): boolean {
  switch (definition.valueType) {
    case 'boolean': return typeof value === 'boolean';
    case 'string': return typeof value === 'string' && value.length <= 2000;
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'select': return typeof value === 'string' && value.length > 0 && value.length <= 200;
    case 'json':
      return value !== null && typeof value === 'object' && !Array.isArray(value)
        && JSON.stringify(value).length <= 50_000;
  }
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Durable configuration persistence. This service is intentionally not wired to HTTP/admin routes yet. */
export class FirestoreAdminConfigurationStore {
  constructor(private readonly db: DocumentDatabase) {}

  async get(configurationId: string): Promise<{ definition: AdminConfigurationDefinition; value: AdminConfigurationValue | null; effectiveValue: unknown }> {
    const definition = getAdminConfiguration(configurationId);
    if (!definition) throw new AdminConfigurationStoreError('UNKNOWN_CONFIGURATION', 'Unknown MEVO configuration.');
    const stored = await this.db.get(VALUES, configurationId) as AdminConfigurationValue | null;
    return {
      definition,
      value: stored,
      effectiveValue: stored ? clone(stored.value) : clone(definition.defaultValue),
    };
  }

  async list(filters: { scope?: string; product?: string; area?: string } = {}) {
    return Promise.all(ADMIN_CONFIGURATION_REGISTER
      .filter((definition) => (!filters.scope || definition.scope === filters.scope)
        && (!filters.product || definition.product === filters.product)
        && (!filters.area || definition.area === filters.area))
      .map(async (definition) => this.get(definition.id)));
  }

  async update(input: {
    configurationId: string;
    value: unknown;
    actorId: string;
    actorRole: AdminRole;
    expectedRevision: number;
  }): Promise<AdminConfigurationValue> {
    const definition = getAdminConfiguration(input.configurationId);
    if (!definition) throw new AdminConfigurationStoreError('UNKNOWN_CONFIGURATION', 'Unknown MEVO configuration.');
    if (!definition.editable || !definition.allowedRoles.includes(input.actorRole)) {
      throw new AdminConfigurationStoreError('FORBIDDEN', 'This administrator role cannot change this configuration.');
    }
    if (!input.actorId.trim() || !validValue(definition, input.value)) {
      throw new AdminConfigurationStoreError('INVALID_VALUE', 'A valid actor and configuration value are required.');
    }

    const now = new Date().toISOString();
    const auditId = randomUUID();
    return this.db.runTransaction(async (tx) => {
      const existing = await tx.get(VALUES, definition.id) as AdminConfigurationValue | null;
      const currentRevision = existing?.revision ?? 0;
      if (currentRevision !== input.expectedRevision) {
        throw new AdminConfigurationStoreError('REVISION_CONFLICT', 'Configuration changed since it was loaded. Refresh before updating.');
      }
      const previousValue = existing ? clone(existing.value) : clone(definition.defaultValue);
      const next: AdminConfigurationValue = {
        configurationId: definition.id,
        value: clone(input.value),
        revision: currentRevision + 1,
        updatedAt: now,
        updatedBy: input.actorId,
        updatedByRole: input.actorRole,
      };
      const audit: AdminConfigurationAuditRecord = {
        id: auditId,
        configurationId: definition.id,
        previousValue,
        nextValue: clone(input.value),
        revision: next.revision,
        actorId: input.actorId,
        actorRole: input.actorRole,
        changedAt: now,
      };
      tx.set(VALUES, definition.id, next);
      tx.create(AUDIT, auditId, audit);
      return next;
    });
  }

  async history(configurationId: string, limit = 100): Promise<AdminConfigurationAuditRecord[]> {
    if (!getAdminConfiguration(configurationId)) {
      throw new AdminConfigurationStoreError('UNKNOWN_CONFIGURATION', 'Unknown MEVO configuration.');
    }
    const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 500);
    const records = await this.db.queryByField(AUDIT, 'configurationId', configurationId, safeLimit);
    return records
      .filter((record): record is AdminConfigurationAuditRecord =>
        typeof record.id === 'string' && typeof record.changedAt === 'string'
        && typeof record.actorId === 'string' && typeof record.revision === 'number')
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  }
}
