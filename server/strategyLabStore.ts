import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createStarterProjectData } from '../src/strategyLab/defaults';
import { specToVisualGraph } from '../src/strategyLab/graphSync';
import { generateMql5FromSpec } from '../src/strategyLab/mql5Generator';
import { buildQuantLabExportPackage } from '../src/strategyLab/quantLabPackage';
import { validateProject } from '../src/strategyLab/validationEngine';
import { computeSpecHash, validateSpecAgainstSchema } from '../src/strategyLab/schema';
import {
  AiProposal,
  ProjectKind,
  QuantLabExportPackage,
  SourceFileRecord,
  StrategyLabProject,
  StrategyLabUser,
  StrategySpecification,
  VisualGraphState,
  QuantLabValidationMetadata,
} from '../src/strategyLab/types';

interface StoredUserRecord extends StrategyLabUser {
  passwordSalt: string;
  passwordHash: string;
}

interface StrategyLabDatabase {
  users: StoredUserRecord[];
  projects: StrategyLabProject[];
}

export class StoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function stableJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableJsonValue);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.keys(value as Record<string, unknown>).sort().map((key) => [
    key,
    stableJsonValue((value as Record<string, unknown>)[key]),
  ]));
}

function computeProjectContentHash(projectId: string, spec: StrategySpecification, graph: VisualGraphState, files: SourceFileRecord[]): string {
  const sourceFiles = files.map((file) => ({
    path: file.path,
    language: file.language,
    content: file.content,
    readOnly: file.readOnly ?? false,
    manualOverride: file.manualOverride ?? false,
  }));
  const canonical = JSON.stringify(stableJsonValue({ projectId, spec, graph, sourceFiles }));
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

const RUNTIME_TOKEN_SECRET = crypto.randomBytes(32).toString('hex');
function getTokenSecret(): string {
  return process.env.SESSION_SECRET || RUNTIME_TOKEN_SECRET;
}

export class StrategyLabStore {
  private readonly baseDir: string;
  private readonly dbFilePath: string;
  private db: StrategyLabDatabase;

  constructor(customDataDir?: string) {
    const rootDir = customDataDir
      ? path.resolve(customDataDir)
      : path.resolve(process.cwd(), '.mevo-data');
    this.baseDir = rootDir;
    const candidate = path.resolve(this.baseDir, 'strategy-lab-db.json');
    if (!candidate.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid storage path outside confined directory.');
    }
    this.dbFilePath = candidate;
    this.db = this.loadFromDisk();
  }

  private loadFromDisk(): StrategyLabDatabase {
    fs.mkdirSync(this.baseDir, { recursive: true });
    if (!fs.existsSync(this.dbFilePath)) {
      const initial: StrategyLabDatabase = { users: [], projects: [] };
      fs.writeFileSync(this.dbFilePath, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(this.dbFilePath, 'utf8');
    try {
      const parsed = JSON.parse(raw) as Partial<StrategyLabDatabase>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      };
    } catch {
      return { users: [], projects: [] };
    }
  }

  private persist(): void {
    fs.mkdirSync(this.baseDir, { recursive: true });
    const tmpPath = `${this.dbFilePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.db, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.dbFilePath);
  }

  private hashPassword(password: string, saltHex: string): string {
    return crypto.scryptSync(password, saltHex, 64).toString('hex');
  }

  issueToken(userId: string): string {
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ sub: userId, exp }), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', getTokenSecret())
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyToken(token: string): StrategyLabUser {
    const parts = token.split('.');
    if (parts.length !== 2) {
      throw new StoreError(401, 'INVALID_TOKEN', 'Malformed authentication token.');
    }
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getTokenSecret())
      .update(payloadB64)
      .digest('base64url');

    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new StoreError(401, 'INVALID_TOKEN', 'Authentication signature verification failed.');
    }

    let decoded: { sub?: string; exp?: number };
    try {
      decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      throw new StoreError(401, 'INVALID_TOKEN', 'Invalid authentication payload.');
    }
    if (!decoded.sub || !decoded.exp || Date.now() > decoded.exp) {
      throw new StoreError(401, 'TOKEN_EXPIRED', 'Session expired. Please sign in again.');
    }

    const user = this.db.users.find((u) => u.id === decoded.sub);
    if (!user) {
      throw new StoreError(401, 'USER_NOT_FOUND', 'User account no longer exists.');
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      createdAt: user.createdAt,
    };
  }

  registerUser(input: { email: string; password: string; fullName: string }): {
    user: StrategyLabUser;
    token: string;
  } {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new StoreError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    }
    if (input.password.length < 8) {
      throw new StoreError(400, 'WEAK_PASSWORD', 'Password must be at least 8 characters long.');
    }
    if (fullName.length < 2) {
      throw new StoreError(400, 'INVALID_NAME', 'Full name must be at least 2 characters.');
    }
    if (this.db.users.some((u) => u.email === email)) {
      throw new StoreError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = this.hashPassword(input.password, salt);
    const createdAt = new Date().toISOString();

    const record: StoredUserRecord = {
      id,
      email,
      fullName,
      createdAt,
      passwordSalt: salt,
      passwordHash: hash,
    };
    this.db.users.push(record);

    // Seed an isolated starter Example Strategy project for the new user
    const starter = createStarterProjectData({
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: id,
      name: 'EMA Cross + RSI Reversal EA',
      projectType: 'expert-advisor',
      mql5Generator: generateMql5FromSpec,
    });
    this.db.projects.push(starter);
    this.persist();

    const user: StrategyLabUser = { id, email, fullName, createdAt };
    return { user, token: this.issueToken(id) };
  }

  authenticateUser(input: { email: string; password: string }): {
    user: StrategyLabUser;
    token: string;
  } {
    const email = input.email.trim().toLowerCase();
    const record = this.db.users.find((u) => u.email === email);
    if (!record) {
      throw new StoreError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    const candidateHash = this.hashPassword(input.password, record.passwordSalt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(record.passwordHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new StoreError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    const user: StrategyLabUser = {
      id: record.id,
      email: record.email,
      fullName: record.fullName,
      createdAt: record.createdAt,
    };
    return { user, token: this.issueToken(record.id) };
  }

  listProjectsForUser(userId: string): StrategyLabProject[] {
    const existing = this.db.projects.filter((p) => p.ownerId === userId);
    if (existing.length === 0) {
      const starter = createStarterProjectData({
        id: `proj-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: userId,
        name: 'EMA Cross + RSI Reversal EA',
        projectType: 'expert-advisor',
        mql5Generator: generateMql5FromSpec,
      });
      this.db.projects.push(starter);
      this.persist();
      return [starter];
    }
    return existing.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getProjectForUser(userId: string, projectId: string): StrategyLabProject {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new StoreError(404, 'PROJECT_NOT_FOUND', 'Strategy Lab project not found.');
    }
    if (project.ownerId !== userId) {
      throw new StoreError(403, 'FORBIDDEN', 'You do not have permission to access this project.');
    }
    return project;
  }

  createProject(
    userId: string,
    input: { name: string; projectType: ProjectKind; description?: string }
  ): StrategyLabProject {
    const name = input.name.trim();
    if (name.length < 2 || name.length > 120) {
      throw new StoreError(400, 'INVALID_PROJECT_NAME', 'Project name must be between 2 and 120 characters.');
    }
    if (!['strategy', 'expert-advisor', 'indicator'].includes(input.projectType)) {
      throw new StoreError(400, 'INVALID_PROJECT_TYPE', 'Invalid project type.');
    }
    const project = createStarterProjectData({
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: userId,
      name,
      projectType: input.projectType,
      mql5Generator: generateMql5FromSpec,
    });
    if (input.description?.trim()) {
      project.description = input.description.trim();
      project.spec.description = input.description.trim();
    }
    this.db.projects.push(project);
    this.persist();
    return project;
  }

  updateProject(
    userId: string,
    projectId: string,
    patch: {
      name?: string;
      description?: string;
      spec?: StrategySpecification;
      visualGraph?: VisualGraphState;
      files?: SourceFileRecord[];
    }
  ): StrategyLabProject {
    const project = this.getProjectForUser(userId, projectId);
    const now = new Date().toISOString();

    if (patch.name !== undefined) {
      const cleanName = patch.name.trim();
      if (cleanName.length < 2 || cleanName.length > 120) {
        throw new StoreError(400, 'INVALID_PROJECT_NAME', 'Project name must be between 2 and 120 characters.');
      }
      project.name = cleanName;
      project.spec.name = cleanName;
    }

    if (patch.description !== undefined) {
      project.description = patch.description.trim();
      project.spec.description = patch.description.trim();
    }

    if (patch.spec !== undefined) {
      const schemaCheck = validateSpecAgainstSchema(patch.spec);
      if (!schemaCheck.valid) {
        throw new StoreError(
          400,
          'INVALID_SPECIFICATION',
          `Specification validation failed: ${schemaCheck.errors[0]?.path} ${schemaCheck.errors[0]?.message}`
        );
      }
      project.spec = patch.spec;
      project.projectType = patch.spec.projectType;
      project.name = patch.spec.name;
      project.description = patch.spec.description;
    }

    if (patch.visualGraph !== undefined) {
      project.visualGraph = patch.visualGraph;
    }

    if (patch.files !== undefined) {
      project.files = patch.files;
    }

    // Keep config/strategy.spec.json in sync
    const specFileIdx = project.files.findIndex((f) => f.path === 'config/strategy.spec.json');
    const serializedSpec = JSON.stringify(project.spec, null, 2);
    if (specFileIdx >= 0) {
      project.files[specFileIdx] = {
        ...project.files[specFileIdx],
        content: serializedSpec,
        updatedAt: now,
      };
    }

    project.updatedAt = now;
    this.persist();
    return project;
  }

  duplicateProject(userId: string, projectId: string): StrategyLabProject {
    const source = this.getProjectForUser(userId, projectId);
    const now = new Date().toISOString();
    const newId = `proj-${crypto.randomUUID().slice(0, 8)}`;
    const copy: StrategyLabProject = JSON.parse(JSON.stringify(source));
    copy.id = newId;
    copy.name = `${source.name} (Copy)`;
    copy.spec.id = newId;
    copy.spec.name = copy.name;
    copy.currentVersionNumber = 1;
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.versions = [
      {
        versionId: `${newId}-v1`,
        versionNumber: 1,
        label: `Duplicated from ${source.name}`,
        createdAt: now,
        contentHash: computeProjectContentHash(newId, copy.spec, copy.visualGraph, copy.files),
        spec: JSON.parse(JSON.stringify(copy.spec)),
        visualGraph: JSON.parse(JSON.stringify(copy.visualGraph)),
        files: JSON.parse(JSON.stringify(copy.files)),
      },
    ];
    copy.auditLog = [
      {
        id: `audit-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actorId: userId,
        action: 'PROJECT_DUPLICATED',
        summary: `Duplicated from "${source.name}"`,
      },
    ];
    this.db.projects.push(copy);
    this.persist();
    return copy;
  }

  deleteProject(userId: string, projectId: string): void {
    const project = this.getProjectForUser(userId, projectId);
    this.db.projects = this.db.projects.filter((p) => p.id !== project.id);
    this.persist();
  }

  saveVersion(userId: string, projectId: string, label: string): StrategyLabProject {
    const project = this.getProjectForUser(userId, projectId);
    const now = new Date().toISOString();
    const nextVersionNumber = project.currentVersionNumber + 1;
    project.currentVersionNumber = nextVersionNumber;
    project.versions.unshift({
      versionId: `${project.id}-v${nextVersionNumber}`,
      versionNumber: nextVersionNumber,
      label: label.trim() || `Saved Snapshot v${nextVersionNumber}`,
      createdAt: now,
      contentHash: computeProjectContentHash(project.id, project.spec, project.visualGraph, project.files),
      spec: JSON.parse(JSON.stringify(project.spec)),
      visualGraph: JSON.parse(JSON.stringify(project.visualGraph)),
      files: JSON.parse(JSON.stringify(project.files)),
    });
    project.auditLog.unshift({
      id: `audit-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: userId,
      action: 'VERSION_SAVED',
      summary: `Saved v${nextVersionNumber}: ${label.trim() || 'Snapshot'}`,
    });
    project.updatedAt = now;
    this.persist();
    return project;
  }

  restoreVersion(userId: string, projectId: string, versionId: string): StrategyLabProject {
    const project = this.getProjectForUser(userId, projectId);
    const snapshot = project.versions.find((v) => v.versionId === versionId);
    if (!snapshot) {
      throw new StoreError(404, 'VERSION_NOT_FOUND', 'Requested project version snapshot was not found.');
    }
    const now = new Date().toISOString();
    project.spec = JSON.parse(JSON.stringify(snapshot.spec));
    project.visualGraph = JSON.parse(JSON.stringify(snapshot.visualGraph));
    project.files = JSON.parse(JSON.stringify(snapshot.files));
    project.name = project.spec.name;
    project.description = project.spec.description;
    project.projectType = project.spec.projectType;
    project.updatedAt = now;
    project.auditLog.unshift({
      id: `audit-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: userId,
      action: 'VERSION_RESTORED',
      summary: `Restored v${snapshot.versionNumber} (${snapshot.label})`,
    });
    this.persist();
    return project;
  }

  recordAiProposal(userId: string, projectId: string, proposal: AiProposal): StrategyLabProject {
    const project = this.getProjectForUser(userId, projectId);
    const now = new Date().toISOString();
    project.aiProposals.unshift(proposal);
    project.auditLog.unshift({
      id: `audit-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: userId,
      action: 'AI_PROPOSAL_GENERATED',
      summary: `[${proposal.mode}] ${proposal.summary}`,
    });
    project.updatedAt = now;
    this.persist();
    return project;
  }

  resolveAiProposal(
    userId: string,
    projectId: string,
    proposalId: string,
    decision: 'accept' | 'reject'
  ): StrategyLabProject {
    const project = this.getProjectForUser(userId, projectId);
    const proposal = project.aiProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      throw new StoreError(404, 'PROPOSAL_NOT_FOUND', 'AI proposal not found.');
    }
    if (proposal.status !== 'pending') {
      throw new StoreError(409, 'PROPOSAL_ALREADY_RESOLVED', `AI proposal already ${proposal.status}.`);
    }

    const now = new Date().toISOString();
    if (decision === 'reject') {
      proposal.status = 'rejected';
      proposal.resolvedAt = now;
      project.auditLog.unshift({
        id: `audit-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actorId: userId,
        action: 'AI_PROPOSAL_REJECTED',
        summary: `Rejected AI proposal: ${proposal.summary}`,
      });
      project.updatedAt = now;
      this.persist();
      return project;
    }

    if (!proposal.proposedSpec) {
      throw new StoreError(400, 'NO_PROPOSED_SPEC', 'Clarification-only proposal has no specification to apply.');
    }

    const schemaCheck = validateSpecAgainstSchema(proposal.proposedSpec);
    if (!schemaCheck.valid) {
      throw new StoreError(400, 'INVALID_AI_SPEC', `Proposed AI spec failed validation: ${schemaCheck.errors[0]?.message}`);
    }

    const appliedSpec: StrategySpecification = JSON.parse(JSON.stringify(proposal.proposedSpec));
    appliedSpec.id = project.id;
    appliedSpec.sourceAssociations.lastSyncedSpecHash = computeSpecHash(appliedSpec);

    const rebuiltGraph = specToVisualGraph(appliedSpec);
    const generatedMql5 = generateMql5FromSpec(appliedSpec);

    project.spec = appliedSpec;
    project.name = appliedSpec.name;
    project.description = appliedSpec.description;
    project.projectType = appliedSpec.projectType;
    project.visualGraph = rebuiltGraph;
    project.files = [
      {
        path: 'src/Main.mq5',
        language: 'mql5',
        content: generatedMql5,
        updatedAt: now,
      },
      {
        path: 'config/strategy.spec.json',
        language: 'json',
        content: JSON.stringify(appliedSpec, null, 2),
        readOnly: true,
        updatedAt: now,
      },
    ];

    proposal.status = 'accepted';
    proposal.resolvedAt = now;
    project.auditLog.unshift({
      id: `audit-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: userId,
      action: 'AI_PROPOSAL_ACCEPTED',
      summary: `Accepted AI proposal: ${proposal.summary}`,
    });
    project.updatedAt = now;
    this.persist();
    return project;
  }

  exportToQuantLab(
    userId: string,
    projectId: string,
    expected: { expectedVersionNumber: number; expectedUpdatedAt: string; expectedSpecHash: string }
  ): { project: StrategyLabProject; exportPackage: QuantLabExportPackage } {
    const project = this.getProjectForUser(userId, projectId);
    if (
      !Number.isSafeInteger(expected.expectedVersionNumber) ||
      typeof expected.expectedUpdatedAt !== 'string' ||
      typeof expected.expectedSpecHash !== 'string' ||
      !expected.expectedSpecHash
    ) {
      throw new StoreError(400, 'EXPORT_PRECONDITION_REQUIRED', 'Export requires the current project version, update timestamp and specification hash.');
    }
    if (
      project.currentVersionNumber !== expected.expectedVersionNumber ||
      project.updatedAt !== expected.expectedUpdatedAt ||
      computeSpecHash(project.spec) !== expected.expectedSpecHash
    ) {
      throw new StoreError(409, 'STALE_EXPORT_REQUEST', 'The project changed after this export was requested. Refresh the project and retry.');
    }

    const validation = validateProject(project);
    const allIssues = [
      ...validation.specification.issues,
      ...validation.logical.issues,
      ...validation.staticCode.issues,
    ];
    const blockingIssues = allIssues.filter((issue) => issue.severity === 'error');
    if (blockingIssues.length > 0) {
      throw new StoreError(409, 'EXPORT_VALIDATION_FAILED', `Quant Lab export is blocked by ${blockingIssues.length} validation error(s). Resolve the project issues and try again.`);
    }

    const contentHash = computeProjectContentHash(project.id, project.spec, project.visualGraph, project.files);
    let snapshot = project.versions.find((version) => version.versionNumber === project.currentVersionNumber);
    const snapshotHash = snapshot
      ? snapshot.contentHash ?? computeProjectContentHash(project.id, snapshot.spec, snapshot.visualGraph, snapshot.files)
      : null;
    if (!snapshot || snapshotHash !== contentHash) {
      if (project.currentVersionNumber >= Number.MAX_SAFE_INTEGER) {
        throw new StoreError(409, 'PROJECT_VERSION_EXHAUSTED', 'The project version counter cannot be advanced safely.');
      }
      const now = new Date().toISOString();
      const nextVersionNumber = project.currentVersionNumber + 1;
      snapshot = {
        versionId: `${project.id}-v${nextVersionNumber}`,
        versionNumber: nextVersionNumber,
        label: 'Quant Lab handoff snapshot',
        createdAt: now,
        contentHash,
        spec: JSON.parse(JSON.stringify(project.spec)),
        visualGraph: JSON.parse(JSON.stringify(project.visualGraph)),
        files: JSON.parse(JSON.stringify(project.files)),
      };
      project.currentVersionNumber = nextVersionNumber;
      project.versions.unshift(snapshot);
    } else if (!snapshot.contentHash) {
      snapshot.contentHash = contentHash;
    }

    const existing = project.lastExportedPackage;
    if (existing && existing.projectContentHash === contentHash && existing.projectVersionId === snapshot.versionId) {
      return { project, exportPackage: existing };
    }

    const entryFile = project.files.find((file) => file.path === project.spec.sourceAssociations.entryFilePath) ?? project.files[0];
    const validationMetadata: QuantLabValidationMetadata = {
      status: 'passed',
      checkedAt: validation.checkedAt,
      specificationValid: validation.specification.valid,
      logicalValid: validation.logical.valid,
      staticCodeValid: validation.staticCode.valid,
      warningCount: allIssues.filter((issue) => issue.severity === 'warning').length,
      compilerStatus: 'not_executed',
      runtimeSimulationStatus: 'deferred_to_quant_lab',
    };
    const exportPackage = buildQuantLabExportPackage(project, {
      handoffId: crypto.randomUUID(),
      projectVersionId: snapshot.versionId,
      projectContentHash: contentHash,
      sourceSha256: crypto.createHash('sha256').update(entryFile?.content ?? '', 'utf8').digest('hex'),
      validationMetadata,
      integrityStatus: 'server-verified',
    });
    const now = new Date().toISOString();
    project.lastExportedPackage = exportPackage;
    project.auditLog.unshift({
      id: `audit-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actorId: userId,
      action: 'QUANT_LAB_EXPORTED',
      summary: `Prepared immutable Quant Lab package ${exportPackage.handoffId} for v${snapshot.versionNumber} (${contentHash})`,
    });
    project.updatedAt = now;
    this.persist();
    return { project, exportPackage };
  }
}
