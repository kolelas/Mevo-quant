import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface CentralUserPublic {
  id: string;
  email: string;
  fullName: string;
  role: 'user' | 'admin';
  entitledModules: string[];
  createdAt: string;
}

interface StoredCentralUser extends CentralUserPublic {
  passwordSalt: string;
  passwordHash: string;
}

interface CentralAuthDatabase {
  users: StoredCentralUser[];
}

export interface PaidModuleDefinition {
  slug: string;
  name: string;
  categoryLabel: string;
  launchPath: string | null;
}

export const PAID_MODULE_CATALOG: PaidModuleDefinition[] = [
  {
    slug: 'quant-lab',
    name: 'Quant Lab',
    categoryLabel: 'Quantitative Research',
    launchPath: '/integration/quant-lab',
  },
  {
    slug: 'strategy-lab',
    name: 'Strategy Lab',
    categoryLabel: 'Strategy Engineering',
    launchPath: '/strategy-lab',
  },
  {
    slug: 'trade-copiers',
    name: 'Trade Copiers',
    categoryLabel: 'Execution & Trade Copying',
    launchPath: '/products/trade-copiers',
  },
  {
    slug: 'market-screeners',
    name: 'Market Screeners',
    categoryLabel: 'Market Screeners',
    launchPath: '/products/market-screeners',
  },
  {
    slug: 'expert-advisors',
    name: 'Expert Advisors',
    categoryLabel: 'Expert Advisors',
    launchPath: '/products/expert-advisors',
  },
  {
    slug: 'indicators',
    name: 'Indicators',
    categoryLabel: 'Indicators',
    launchPath: '/products/indicators',
  },
  {
    slug: 'trading-signals',
    name: 'Trading Signals',
    categoryLabel: 'Trading Signals',
    launchPath: '/products/signals',
  },
  {
    slug: 'charting',
    name: 'Charting',
    categoryLabel: 'Charting',
    launchPath: '/products/charting',
  },
];

const VALID_MODULE_SLUGS = new Set(PAID_MODULE_CATALOG.map((m) => m.slug));

export class AuthStoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const RUNTIME_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return (process.env.SESSION_SECRET || '').trim() || RUNTIME_SESSION_SECRET;
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 200;
}

export function sanitizeModuleList(modules: unknown): string[] {
  if (!Array.isArray(modules)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of modules) {
    if (typeof item !== 'string') continue;
    const slug = item.trim().toLowerCase();
    if (VALID_MODULE_SLUGS.has(slug) && !seen.has(slug)) {
      seen.add(slug);
      clean.push(slug);
    }
  }
  return clean;
}

export function hasModuleEntitlement(
  user: (Pick<CentralUserPublic, 'entitledModules'> & Partial<Pick<CentralUserPublic, 'role'>>) | null | undefined,
  moduleSlug: string
): boolean {
  if (!user) return false;
  const normalized = moduleSlug.trim().toLowerCase();
  if (!VALID_MODULE_SLUGS.has(normalized)) return false;
  // Server-authorized administrator access: full access to all terminals and modules without paywalls
  if (user.role === 'admin') {
    return true;
  }
  return user.entitledModules.includes(normalized);
}

export function isValidModuleSlug(moduleSlug: string): boolean {
  return VALID_MODULE_SLUGS.has(moduleSlug.trim().toLowerCase());
}

export class CentralAuthStore {
  private readonly baseDir: string;
  private readonly dbFilePath: string;
  private db: CentralAuthDatabase;

  constructor(customDataDir?: string) {
    const configuredDir =
      customDataDir ||
      (process.env.MEVO_AUTH_DB_DIR || '').trim() ||
      path.resolve(process.cwd(), '.mevo-data');
    this.baseDir = path.resolve(configuredDir);
    const candidate = path.resolve(this.baseDir, 'central-auth-db.json');
    if (!candidate.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid central auth storage path outside confined directory.');
    }
    this.dbFilePath = candidate;
    this.db = this.loadFromDisk();
    this.syncDesignatedAdmin();
  }

  private syncDesignatedAdmin(): void {
    const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL || 'blacquebeat@gmail.com');
    const existing = this.db.users.find((u) => u.email === adminEmail);
    if (existing) {
      let changed = false;
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        changed = true;
      }
      if (changed) {
        this.persist();
      }
    } else {
      // In development mode or if database has no users, create initial admin record
      this.ensureAdminUser();
    }
  }

  ensureAdminUser(): CentralUserPublic {
    const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL || 'blacquebeat@gmail.com');
    const existing = this.db.users.find((u) => u.email === adminEmail);
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        this.persist();
      }
      return this.toPublicUser(existing);
    }
    const saltHex = crypto.randomBytes(16).toString('hex');
    const adminRecord: StoredCentralUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email: adminEmail,
      fullName: 'MEVO Administrator',
      role: 'admin',
      entitledModules: [...VALID_MODULE_SLUGS],
      createdAt: new Date().toISOString(),
      passwordSalt: saltHex,
      passwordHash: this.hashPassword(
        process.env.ADMIN_INITIAL_PASSWORD || 'MevoQuant2026Admin!',
        saltHex
      ),
    };
    this.db.users.push(adminRecord);
    this.persist();
    return this.toPublicUser(adminRecord);
  }

  getAdminUser(): CentralUserPublic | null {
    const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL || 'blacquebeat@gmail.com');
    const user =
      this.db.users.find((u) => u.email === adminEmail) ||
      this.db.users.find((u) => u.role === 'admin');
    return user ? this.toPublicUser(user) : null;
  }

  private loadFromDisk(): CentralAuthDatabase {
    fs.mkdirSync(this.baseDir, { recursive: true });
    if (!fs.existsSync(this.dbFilePath)) {
      const initial: CentralAuthDatabase = { users: [] };
      fs.writeFileSync(this.dbFilePath, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    try {
      const raw = fs.readFileSync(this.dbFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CentralAuthDatabase>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
      };
    } catch {
      return { users: [] };
    }
  }

  private persist(): void {
    fs.mkdirSync(this.baseDir, { recursive: true });
    const tmpPath = `${this.dbFilePath}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.db, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.dbFilePath);
  }

  private toPublicUser(user: StoredCentralUser): CentralUserPublic {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      entitledModules: [...user.entitledModules],
      createdAt: user.createdAt,
    };
  }

  private hashPassword(password: string, saltHex: string): string {
    return crypto.scryptSync(password, saltHex, 64).toString('hex');
  }

  private verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
    const computed = Buffer.from(this.hashPassword(password, saltHex), 'hex');
    const expected = Buffer.from(expectedHashHex, 'hex');
    return computed.length === expected.length && crypto.timingSafeEqual(computed, expected);
  }

  hasAdmin(): boolean {
    return this.db.users.some((u) => u.role === 'admin');
  }

  issueToken(userId: string): string {
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ sub: userId, exp }), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyToken(token: string): CentralUserPublic {
    const parts = token.split('.');
    if (parts.length !== 2) {
      throw new AuthStoreError(401, 'INVALID_TOKEN', 'Malformed session token.');
    }
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payloadB64)
      .digest('base64url');
    const actualBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expectedSig);
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      throw new AuthStoreError(401, 'INVALID_TOKEN', 'Session signature verification failed.');
    }

    let decoded: { sub?: string; exp?: number };
    try {
      decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        sub?: string;
        exp?: number;
      };
    } catch {
      throw new AuthStoreError(401, 'INVALID_TOKEN', 'Unreadable session payload.');
    }

    if (!decoded.sub || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      throw new AuthStoreError(401, 'SESSION_EXPIRED', 'Session expired. Please sign in again.');
    }

    const user = this.db.users.find((u) => u.id === decoded.sub);
    if (!user) {
      throw new AuthStoreError(401, 'USER_NOT_FOUND', 'Account no longer exists.');
    }
    return this.toPublicUser(user);
  }

  register(input: {
    email: string;
    fullName: string;
    password: string;
  }): { user: CentralUserPublic; token: string } {
    const email = normalizeEmail(input.email || '');
    const fullName = (input.fullName || '').trim().slice(0, 120);
    const password = input.password || '';

    if (!isValidEmail(email)) {
      throw new AuthStoreError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
    }
    if (fullName.length < 2) {
      throw new AuthStoreError(400, 'INVALID_NAME', 'Enter your full name (at least 2 characters).');
    }
    if (password.length < 8 || password.length > 200) {
      throw new AuthStoreError(
        400,
        'WEAK_PASSWORD',
        'Password must be between 8 and 200 characters.'
      );
    }
    if (this.db.users.some((u) => u.email === email)) {
      throw new AuthStoreError(
        409,
        'EMAIL_IN_USE',
        'An account with this email address already exists.'
      );
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const record: StoredCentralUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email,
      fullName,
      role: 'user',
      entitledModules: [], // Paid terminals/modules must be purchased/granted explicitly
      createdAt: new Date().toISOString(),
      passwordSalt: saltHex,
      passwordHash: this.hashPassword(password, saltHex),
    };

    this.db.users.push(record);
    this.persist();

    return {
      user: this.toPublicUser(record),
      token: this.issueToken(record.id),
    };
  }

  login(input: { email: string; password: string }): { user: CentralUserPublic; token: string } {
    const email = normalizeEmail(input.email || '');
    const password = input.password || '';
    if (!email || !password) {
      throw new AuthStoreError(400, 'MISSING_CREDENTIALS', 'Email and password are required.');
    }

    const user = this.db.users.find((u) => u.email === email);
    if (!user || !this.verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      throw new AuthStoreError(401, 'INVALID_CREDENTIALS', 'Invalid email address or password.');
    }

    return {
      user: this.toPublicUser(user),
      token: this.issueToken(user.id),
    };
  }

  claimInitialAdmin(input: {
    email: string;
    fullName: string;
    password: string;
    passcode?: string;
  }): { user: CentralUserPublic; token: string } {
    const configuredPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (configuredPasscode) {
      const provided = (input.passcode || '').trim();
      const expectedDigest = crypto.createHash('sha256').update(configuredPasscode, 'utf8').digest();
      const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
      if (!provided || !crypto.timingSafeEqual(expectedDigest, providedDigest)) {
        throw new AuthStoreError(403, 'INVALID_ADMIN_PASSCODE', 'Invalid administrator passcode.');
      }
    } else if (this.hasAdmin()) {
      throw new AuthStoreError(
        403,
        'ADMIN_ALREADY_CLAIMED',
        'An administrator account has already been established for this environment.'
      );
    }

    const email = normalizeEmail(input.email || '');
    const fullName = (input.fullName || '').trim().slice(0, 120);
    const password = input.password || '';

    if (!isValidEmail(email)) {
      throw new AuthStoreError(400, 'INVALID_EMAIL', 'Enter a valid administrator email address.');
    }
    if (password.length < 8 || password.length > 200) {
      throw new AuthStoreError(
        400,
        'WEAK_PASSWORD',
        'Administrator password must be at least 8 characters.'
      );
    }

    const existing = this.db.users.find((u) => u.email === email);
    if (existing) {
      if (!this.verifyPassword(password, existing.passwordSalt, existing.passwordHash)) {
        throw new AuthStoreError(
          401,
          'INVALID_CREDENTIALS',
          'Existing account password did not match.'
        );
      }
      existing.role = 'admin';
      if (fullName.length >= 2) existing.fullName = fullName;
      this.persist();
      return {
        user: this.toPublicUser(existing),
        token: this.issueToken(existing.id),
      };
    }

    if (fullName.length < 2) {
      throw new AuthStoreError(
        400,
        'INVALID_NAME',
        'Enter the administrator name (at least 2 characters).'
      );
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const adminUser: StoredCentralUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email,
      fullName,
      role: 'admin',
      entitledModules: ['quant-lab', 'strategy-lab'],
      createdAt: new Date().toISOString(),
      passwordSalt: saltHex,
      passwordHash: this.hashPassword(password, saltHex),
    };
    this.db.users.push(adminUser);
    this.persist();

    return {
      user: this.toPublicUser(adminUser),
      token: this.issueToken(adminUser.id),
    };
  }

  getUserById(userId: string): CentralUserPublic | null {
    const user = this.db.users.find((u) => u.id === userId);
    return user ? this.toPublicUser(user) : null;
  }

  listUsers(): CentralUserPublic[] {
    return this.db.users.map((u) => this.toPublicUser(u));
  }

  updateUserEntitlements(userId: string, moduleSlugs: string[]): CentralUserPublic {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) {
      throw new AuthStoreError(404, 'USER_NOT_FOUND', 'Customer account not found.');
    }
    user.entitledModules = sanitizeModuleList(moduleSlugs);
    this.persist();
    return this.toPublicUser(user);
  }
}
