import fs from 'node:fs';
import path from 'node:path';
import {
  contentTypeFromMediaKey,
  extractMediaKeyFromUrl,
  MEDIA_KEY_REGEX,
} from '../shared/media.ts';
import { generateRandomHex } from '../shared/totp.ts';
import {
  INITIAL_EVENTS_SEED,
  normalizeUsername,
  type AddPhotosInput,
  type PublicUser,
  type SharedEvent,
  type UserRole,
} from '../shared/validation.ts';

export interface UserRecord {
  id: string;
  username: string;
  role: UserRole;
  totpSecret: string;
  createdAt: string;
  lastUsedStep: number | null;
  failedAttempts: number;
  lockedUntil: number;
  tokenVersion: number;
}

interface LegacyAuthRecord {
  totpSecret: string;
  label: string;
  createdAt: string;
  lastUsedStep: number | null;
}

interface LocalDbSchema {
  events: SharedEvent[];
  users: UserRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'timeline-db.json');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

const assertConfinedPath = (targetPath: string, baseDir = DATA_DIR): void => {
  if (!targetPath.startsWith(baseDir + path.sep)) {
    throw new Error('Resolved path escapes confined storage directory');
  }
};

const sortAscending = (events: SharedEvent[]): SharedEvent[] =>
  [...events].sort((a, b) => a.date.localeCompare(b.date));

const cloneSeed = (): SharedEvent[] =>
  JSON.parse(JSON.stringify(INITIAL_EVENTS_SEED)) as SharedEvent[];

const toPublicUser = (u: UserRecord): PublicUser => ({
  id: u.id,
  username: u.username,
  role: u.role,
  createdAt: u.createdAt,
});

const normalizeUserRecord = (raw: Partial<UserRecord>): UserRecord => ({
  id: String(raw.id || `usr-${generateRandomHex(8)}`),
  username: normalizeUsername(raw.username || 'admin') || 'admin',
  role: raw.role === 'admin' ? 'admin' : 'editor',
  totpSecret: String(raw.totpSecret || ''),
  createdAt: raw.createdAt || new Date().toISOString(),
  lastUsedStep: typeof raw.lastUsedStep === 'number' ? raw.lastUsedStep : null,
  failedAttempts: typeof raw.failedAttempts === 'number' ? raw.failedAttempts : 0,
  lockedUntil: typeof raw.lockedUntil === 'number' ? raw.lockedUntil : 0,
  tokenVersion: typeof raw.tokenVersion === 'number' && raw.tokenVersion >= 1 ? raw.tokenVersion : 1,
});

const writeDb = (data: LocalDbSchema): void => {
  assertConfinedPath(DB_FILE);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = path.resolve(
    DATA_DIR,
    `timeline-db.${Date.now()}.${generateRandomHex(6)}.tmp`
  );
  assertConfinedPath(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });
  fs.renameSync(tmpFile, DB_FILE);
  try {
    fs.chmodSync(DB_FILE, 0o600);
  } catch {
    // Best-effort permission tightening on non-POSIX filesystems
  }
};

const deleteMediaKeyInternal = (key: string): void => {
  if (!MEDIA_KEY_REGEX.test(key)) return;
  const filePath = path.resolve(UPLOADS_DIR, key);
  assertConfinedPath(filePath, UPLOADS_DIR);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors
  }
};

const cleanupRemovedPhotoUrls = (urls: string[]): void => {
  for (const url of urls) {
    const key = extractMediaKeyFromUrl(url);
    if (key) {
      deleteMediaKeyInternal(key);
    }
  }
};

const ensureDbFile = (): LocalDbSchema => {
  assertConfinedPath(DB_FILE);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: LocalDbSchema = {
      events: sortAscending(cloneSeed()),
      users: [],
    };
    writeDb(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema> & {
      auth?: LegacyAuthRecord | null;
    };

    const events =
      Array.isArray(parsed.events) && parsed.events.length > 0
        ? sortAscending(parsed.events)
        : sortAscending(cloneSeed());

    let users: UserRecord[] = Array.isArray(parsed.users)
      ? parsed.users.map(normalizeUserRecord)
      : [];
    let needsPersist = false;

    // Seamless one-time migration from legacy single-admin schema
    if (users.length === 0 && parsed.auth && typeof parsed.auth.totpSecret === 'string') {
      const migratedUsername =
        normalizeUsername(parsed.auth.label).replace(/[^a-z0-9._-]/g, '') || 'admin';
      users = [
        {
          id: `usr-admin-${generateRandomHex(8)}`,
          username: migratedUsername,
          role: 'admin',
          totpSecret: parsed.auth.totpSecret,
          createdAt: parsed.auth.createdAt || new Date().toISOString(),
          lastUsedStep: parsed.auth.lastUsedStep ?? null,
          failedAttempts: 0,
          lockedUntil: 0,
          tokenVersion: 1,
        },
      ];
      needsPersist = true;
    }

    const db: LocalDbSchema = { events, users };
    if (needsPersist) {
      writeDb(db);
    }
    return db;
  } catch {
    const fallback: LocalDbSchema = {
      events: sortAscending(cloneSeed()),
      users: [],
    };
    writeDb(fallback);
    return fallback;
  }
};

export const localStore = {
  // --------------------------------------------------------------------------
  // Local Media File Storage (Dev counterpart to Cloudflare R2)
  // --------------------------------------------------------------------------
  saveMediaFile(key: string, bytes: Uint8Array): void {
    if (!MEDIA_KEY_REGEX.test(key)) {
      throw new Error('Invalid media key');
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true, mode: 0o700 });
    }
    const targetPath = path.resolve(UPLOADS_DIR, key);
    assertConfinedPath(targetPath, UPLOADS_DIR);
    fs.writeFileSync(targetPath, bytes, { mode: 0o600 });
  },

  readMediaFile(
    key: string
  ): { bytes: Buffer; contentType: 'image/jpeg' | 'image/png' | 'image/webp' } | null {
    const contentType = contentTypeFromMediaKey(key);
    if (!contentType) return null;
    const targetPath = path.resolve(UPLOADS_DIR, key);
    assertConfinedPath(targetPath, UPLOADS_DIR);
    if (!fs.existsSync(targetPath)) return null;
    return {
      bytes: fs.readFileSync(targetPath),
      contentType,
    };
  },

  // --------------------------------------------------------------------------
  // Events & Photos
  // --------------------------------------------------------------------------
  listEvents(): SharedEvent[] {
    return ensureDbFile().events;
  },

  addPhotosToEvent(input: AddPhotosInput): {
    events: SharedEvent[];
    targetEventId: string;
  } {
    const db = ensureDbFile();
    const existingIdx = db.events.findIndex((e) => e.date === input.date);
    let targetEventId: string;

    if (existingIdx > -1) {
      targetEventId = db.events[existingIdx].id;
      db.events[existingIdx] = {
        ...db.events[existingIdx],
        title: input.title || db.events[existingIdx].title,
        location: input.location || db.events[existingIdx].location,
        themeColor: input.themeColor || db.events[existingIdx].themeColor,
        photos: [...db.events[existingIdx].photos, ...input.photos],
      };
    } else {
      targetEventId = `evt-${input.date}-${generateRandomHex(4)}`;
      db.events.push({
        id: targetEventId,
        date: input.date,
        title: input.title,
        location: input.location,
        themeColor: input.themeColor,
        photos: input.photos,
      });
    }

    db.events = sortAscending(db.events);
    writeDb(db);
    return { events: db.events, targetEventId };
  },

  updatePhotoUrl(
    eventId: string,
    photoId: string,
    newUrl: string
  ): { ok: true; events: SharedEvent[] } | { ok: false; error: string } {
    const db = ensureDbFile();
    let oldUrl: string | null = null;
    let found = false;

    db.events = db.events.map((evt) => {
      if (evt.id !== eventId) return evt;
      return {
        ...evt,
        photos: evt.photos.map((p) => {
          if (p.id !== photoId) return p;
          found = true;
          oldUrl = p.url;
          return { ...p, url: newUrl };
        }),
      };
    });

    if (!found) {
      return { ok: false, error: 'Không tìm thấy ảnh cần cập nhật.' };
    }

    writeDb(db);
    if (oldUrl && oldUrl !== newUrl) {
      cleanupRemovedPhotoUrls([oldUrl]);
    }
    return { ok: true, events: db.events };
  },

  deletePhoto(eventId: string, photoId: string): SharedEvent[] {
    const db = ensureDbFile();
    const removedUrls: string[] = [];
    const updated = db.events
      .map((evt) => {
        if (evt.id !== eventId) return evt;
        const kept = evt.photos.filter((p) => {
          if (p.id === photoId) {
            removedUrls.push(p.url);
            return false;
          }
          return true;
        });
        return { ...evt, photos: kept };
      })
      .filter((evt) => evt.photos.length > 0);

    if (updated.length === 0) {
      return db.events;
    }

    db.events = sortAscending(updated);
    writeDb(db);
    cleanupRemovedPhotoUrls(removedUrls);
    return db.events;
  },

  deleteEvent(eventId: string): SharedEvent[] {
    const db = ensureDbFile();
    if (db.events.length <= 1) {
      return db.events;
    }
    const target = db.events.find((e) => e.id === eventId);
    const removedUrls = target ? target.photos.map((p) => p.url) : [];
    db.events = sortAscending(db.events.filter((e) => e.id !== eventId));
    writeDb(db);
    cleanupRemovedPhotoUrls(removedUrls);
    return db.events;
  },

  resetEvents(): SharedEvent[] {
    const db = ensureDbFile();
    const removedUrls = db.events.flatMap((e) => e.photos.map((p) => p.url));
    db.events = sortAscending(cloneSeed());
    writeDb(db);
    cleanupRemovedPhotoUrls(removedUrls);
    return db.events;
  },

  // --------------------------------------------------------------------------
  // Multi-User Auth & RBAC (Admin + Editors)
  // --------------------------------------------------------------------------
  hasAnyAdmin(): boolean {
    return ensureDbFile().users.some((u) => u.role === 'admin');
  },

  getUserCount(): number {
    return ensureDbFile().users.length;
  },

  listUsersPublic(): PublicUser[] {
    return ensureDbFile().users.map(toPublicUser);
  },

  findUserById(userId: string): UserRecord | null {
    return ensureDbFile().users.find((u) => u.id === userId) ?? null;
  },

  findUserByUsername(username: string): UserRecord | null {
    const normalized = normalizeUsername(username);
    return (
      ensureDbFile().users.find((u) => normalizeUsername(u.username) === normalized) ??
      null
    );
  },

  getSingleUserIfOnlyOne(): UserRecord | null {
    const users = ensureDbFile().users;
    return users.length === 1 ? users[0] : null;
  },

  createFirstAdmin(record: {
    username: string;
    totpSecret: string;
    createdAt: string;
    lastUsedStep: number | null;
  }): UserRecord | null {
    const db = ensureDbFile();
    if (db.users.some((u) => u.role === 'admin')) {
      return null;
    }
    const adminUser: UserRecord = {
      id: `usr-admin-${generateRandomHex(8)}`,
      username: normalizeUsername(record.username) || 'admin',
      role: 'admin',
      totpSecret: record.totpSecret,
      createdAt: record.createdAt,
      lastUsedStep: record.lastUsedStep,
      failedAttempts: 0,
      lockedUntil: 0,
      tokenVersion: 1,
    };
    db.users.push(adminUser);
    writeDb(db);
    return adminUser;
  },

  createEditor(
    username: string,
    totpSecret: string
  ): { ok: true; user: PublicUser } | { ok: false; error: string } {
    const db = ensureDbFile();
    const normalized = normalizeUsername(username);
    if (db.users.some((u) => normalizeUsername(u.username) === normalized)) {
      return { ok: false, error: 'Tên đăng nhập này đã tồn tại.' };
    }
    const newUser: UserRecord = {
      id: `usr-editor-${generateRandomHex(8)}`,
      username: normalized,
      role: 'editor',
      totpSecret,
      createdAt: new Date().toISOString(),
      lastUsedStep: null,
      failedAttempts: 0,
      lockedUntil: 0,
      tokenVersion: 1,
    };
    db.users.push(newUser);
    writeDb(db);
    return { ok: true, user: toPublicUser(newUser) };
  },

  deleteEditor(
    userId: string
  ): { ok: true; users: PublicUser[] } | { ok: false; error: string } {
    const db = ensureDbFile();
    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      return { ok: false, error: 'Không tìm thấy tài khoản.' };
    }
    if (target.role === 'admin') {
      return { ok: false, error: 'Không thể xóa tài khoản quản trị viên chính.' };
    }
    db.users = db.users.filter((u) => u.id !== userId);
    writeDb(db);
    return { ok: true, users: db.users.map(toPublicUser) };
  },

  recordFailedOtpAttempt(
    userId: string,
    maxAttempts: number,
    lockDurationMs: number
  ): void {
    const db = ensureDbFile();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return;
    const now = Date.now();
    const nextAttempts = (db.users[idx].failedAttempts ?? 0) + 1;
    if (nextAttempts >= maxAttempts) {
      db.users[idx].failedAttempts = 0;
      db.users[idx].lockedUntil = now + lockDurationMs;
    } else {
      db.users[idx].failedAttempts = nextAttempts;
      db.users[idx].lockedUntil = 0;
    }
    writeDb(db);
  },

  recordSuccessfulOtpLogin(userId: string, step: number): void {
    const db = ensureDbFile();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return;
    db.users[idx].lastUsedStep = step;
    db.users[idx].failedAttempts = 0;
    db.users[idx].lockedUntil = 0;
    writeDb(db);
  },

  incrementTokenVersion(userId: string): void {
    const db = ensureDbFile();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return;
    db.users[idx].tokenVersion = (db.users[idx].tokenVersion ?? 1) + 1;
    writeDb(db);
  },
};
