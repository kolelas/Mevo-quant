import crypto from 'node:crypto';
import {
  CentralIdentityRepository,
  CentralIdentityRepositoryError,
  type CentralIdentityRecord,
} from './centralIdentityRepository';
import { PAID_MODULE_CATALOG, sanitizeModuleList } from './centralAuthStore';

export interface CentralUserPublic {
  id: string;
  email: string;
  fullName: string;
  role: 'user' | 'admin';
  entitledModules: string[];
  createdAt: string;
}

export class CentralAuthServiceError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = 'CentralAuthServiceError';
  }
}

const RUNTIME_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const normalizeEmail = (value: string) => value.trim().toLowerCase();
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 200;

function publicUser(user: CentralIdentityRecord): CentralUserPublic {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    entitledModules: [...user.entitledModules],
    createdAt: user.createdAt,
  };
}

function mapRepositoryError(error: unknown): never {
  if (error instanceof CentralIdentityRepositoryError) {
    if (error.code === 'EMAIL_IN_USE') throw new CentralAuthServiceError(409, error.code, error.message);
    if (error.code === 'USER_NOT_FOUND') throw new CentralAuthServiceError(404, error.code, error.message);
    throw new CentralAuthServiceError(500, error.code, error.message);
  }
  throw error;
}

export class CentralAuthService {
  constructor(
    private readonly repository: CentralIdentityRepository,
    private readonly sessionSecret = (process.env.SESSION_SECRET || '').trim() || RUNTIME_SESSION_SECRET,
  ) {
    if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET?.trim()) {
      throw new Error('SESSION_SECRET must be configured before central sessions can be issued in production.');
    }
  }

  private hashPassword(password: string, salt: string): string {
    return crypto.scryptSync(password, salt, 64).toString('hex');
  }

  private verifyPassword(password: string, salt: string, expectedHash: string): boolean {
    const actual = Buffer.from(this.hashPassword(password, salt), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  }

  private issueToken(userId: string): string {
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ sub: userId, exp }), 'utf8').toString('base64url');
    const signature = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('base64url');
    return payload + '.' + signature;
  }

  async verifyToken(token: string): Promise<CentralUserPublic> {
    const parts = token.split('.');
    if (parts.length !== 2) throw new CentralAuthServiceError(401, 'INVALID_TOKEN', 'Malformed session token.');
    const [payload, signature] = parts;
    const expected = crypto.createHmac('sha256', this.sessionSecret).update(payload).digest('base64url');
    const actualBytes = Buffer.from(signature);
    const expectedBytes = Buffer.from(expected);
    if (actualBytes.length !== expectedBytes.length || !crypto.timingSafeEqual(actualBytes, expectedBytes)) {
      throw new CentralAuthServiceError(401, 'INVALID_TOKEN', 'Session signature verification failed.');
    }
    let decoded: { sub?: string; exp?: number };
    try {
      decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: string; exp?: number };
    } catch {
      throw new CentralAuthServiceError(401, 'INVALID_TOKEN', 'Unreadable session payload.');
    }
    if (!decoded.sub || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      throw new CentralAuthServiceError(401, 'SESSION_EXPIRED', 'Session expired. Please sign in again.');
    }
    const user = await this.repository.getById(decoded.sub);
    if (!user) throw new CentralAuthServiceError(401, 'USER_NOT_FOUND', 'Account no longer exists.');
    return publicUser(user);
  }

  async register(input: { email: string; fullName: string; password: string }): Promise<{ user: CentralUserPublic; token: string }> {
    const email = normalizeEmail(input.email || '');
    const fullName = (input.fullName || '').trim().slice(0, 120);
    const password = input.password || '';
    if (!validEmail(email)) throw new CentralAuthServiceError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
    if (fullName.length < 2) throw new CentralAuthServiceError(400, 'INVALID_NAME', 'Enter your full name (at least 2 characters).');
    if (password.length < 8 || password.length > 200) throw new CentralAuthServiceError(400, 'WEAK_PASSWORD', 'Password must be between 8 and 200 characters.');
    const salt = crypto.randomBytes(16).toString('hex');
    const record: CentralIdentityRecord = {
      id: 'usr_' + crypto.randomUUID().replace(/-/g, ''),
      email,
      fullName,
      role: 'user',
      entitledModules: [],
      createdAt: new Date().toISOString(),
      passwordSalt: salt,
      passwordHash: this.hashPassword(password, salt),
      recordType: 'central-user',
    };
    try {
      const created = await this.repository.create(record);
      return { user: publicUser(created), token: this.issueToken(created.id) };
    } catch (error) {
      mapRepositoryError(error);
    }
  }

  async login(input: { email: string; password: string }): Promise<{ user: CentralUserPublic; token: string }> {
    const email = normalizeEmail(input.email || '');
    const password = input.password || '';
    if (!email || !password) throw new CentralAuthServiceError(400, 'MISSING_CREDENTIALS', 'Email and password are required.');
    const user = await this.repository.getByEmail(email);
    if (!user || !this.verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      throw new CentralAuthServiceError(401, 'INVALID_CREDENTIALS', 'Invalid email address or password.');
    }
    return { user: publicUser(user), token: this.issueToken(user.id) };
  }

  async getUserById(userId: string): Promise<CentralUserPublic | null> {
    const user = await this.repository.getById(userId);
    return user ? publicUser(user) : null;
  }

  async listUsers(): Promise<CentralUserPublic[]> {
    return (await this.repository.list()).map(publicUser);
  }

  async updateUserEntitlements(userId: string, modules: unknown): Promise<CentralUserPublic> {
    try {
      const user = await this.repository.update(userId, { entitledModules: sanitizeModuleList(modules) });
      return publicUser(user);
    } catch (error) {
      mapRepositoryError(error);
    }
  }

  async hasAdmin(): Promise<boolean> {
    return (await this.repository.list()).some((user) => user.role === 'admin');
  }

  async ensureAdminUser(): Promise<CentralUserPublic> {
    const email = normalizeEmail(process.env.ADMIN_EMAIL || '');
    const password = process.env.ADMIN_INITIAL_PASSWORD || '';
    if (!validEmail(email)) throw new Error('ADMIN_EMAIL must be configured with a valid address before administrator bootstrap.');
    if (password.length < 12) throw new Error('ADMIN_INITIAL_PASSWORD must be configured (minimum 12 characters) before administrator bootstrap.');
    const salt = crypto.randomBytes(16).toString('hex');
    const candidate: CentralIdentityRecord = {
      id: 'usr_' + crypto.randomUUID().replace(/-/g, ''),
      email,
      fullName: 'MEVO Administrator',
      role: 'admin',
      entitledModules: PAID_MODULE_CATALOG.map((module) => module.slug),
      createdAt: new Date().toISOString(),
      passwordSalt: salt,
      passwordHash: this.hashPassword(password, salt),
      recordType: 'central-user',
    };
    const admin = await this.repository.ensureAdministrator(email, () => candidate);
    return publicUser(admin);
  }
}
