import {
  buildOtpAuthUri,
  generateRandomHex,
  generateTotpSecret,
  signToken,
  verifyToken,
  verifyTotpCode,
} from '../../shared/totp';
import {
  bytesToBase64,
  detectImageFormat,
  extractMediaKeyFromUrl,
  generateMediaKey,
  MAX_MEDIA_UPLOAD_BYTES,
  MEDIA_KEY_REGEX,
} from '../../shared/media';
import {
  INITIAL_EVENTS_SEED,
  isValidPhotoUrl,
  normalizeUsername,
  validateAddPhotosPayload,
  validateUsername,
  type AddPhotosInput,
  type PublicUser,
  type SharedEvent,
  type UserRole,
} from '../../shared/validation';

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

interface R2ObjectBodyLike {
  body: ReadableStream | null;
  httpEtag?: string;
  httpMetadata?: {
    contentType?: string;
  };
}

interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
    }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(keys: string | string[]): Promise<void>;
}

interface Env {
  DB: D1DatabaseLike;
  PHOTOS_BUCKET?: R2BucketLike;
  SESSION_SECRET?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface EventRow {
  id: string;
  date: string;
  title: string;
  location: string;
  theme_color: string;
}

interface PhotoRow {
  id: string;
  event_id: string;
  url: string;
  caption: string;
}

interface UserRow {
  id: string;
  username: string;
  role: UserRole;
  totp_secret: string;
  last_used_step: number | null;
  failed_attempts: number;
  locked_until: number;
  token_version: number;
  created_at: string;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const SETUP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 8;
const LOCK_DURATION_MS = 5 * 60 * 1000;
const MAX_JSON_BODY_BYTES = 15 * 1024 * 1024;

const GENERIC_LOGIN_ERROR =
  'Tên đăng nhập hoặc mã OTP không đúng (hoặc mã đã được sử dụng).';

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });

const decodeRouteParam = (raw: string): string | null => {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
};

const cleanupR2MediaUrls = async (
  bucket: R2BucketLike | undefined,
  urls: string[]
): Promise<void> => {
  if (!bucket || urls.length === 0) return;
  const keys = urls
    .map(extractMediaKeyFromUrl)
    .filter((k): k is string => Boolean(k));
  if (keys.length === 0) return;
  try {
    await bucket.delete(keys);
  } catch {
    // Best-effort cleanup of orphaned R2 objects
  }
};

const toPublicUser = (row: UserRow): PublicUser => ({
  id: row.id,
  username: row.username,
  role: row.role,
  createdAt: row.created_at,
});

const getBearerToken = (request: Request): string => {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice('Bearer '.length).trim();
};

const getSigningSecret = async (env: Env): Promise<string> => {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16) {
    return env.SESSION_SECRET.trim();
  }
  const existing = await env.DB.prepare(
    'SELECT value FROM app_config WHERE key = ?'
  )
    .bind('session_secret')
    .first<{ value: string }>();
  if (existing?.value) return existing.value;

  const generated = generateRandomHex(32);
  await env.DB.prepare(
    'INSERT OR IGNORE INTO app_config (key, value) VALUES (?, ?)'
  )
    .bind('session_secret', generated)
    .run();

  const persisted = await env.DB.prepare(
    'SELECT value FROM app_config WHERE key = ?'
  )
    .bind('session_secret')
    .first<{ value: string }>();
  return persisted?.value || generated;
};

const checkSetupRateLimitD1 = async (db: D1DatabaseLike): Promise<boolean> => {
  const row = await db
    .prepare('SELECT value FROM app_config WHERE key = ?')
    .bind('setup_lock_state')
    .first<{ value: string }>();
  if (!row?.value) return true;
  try {
    const parsed = JSON.parse(row.value) as { lockedUntil?: number };
    return !(typeof parsed.lockedUntil === 'number' && parsed.lockedUntil > Date.now());
  } catch {
    return true;
  }
};

const recordSetupFailureD1 = async (db: D1DatabaseLike): Promise<void> => {
  const row = await db
    .prepare('SELECT value FROM app_config WHERE key = ?')
    .bind('setup_lock_state')
    .first<{ value: string }>();
  let attempts = 0;
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as { attempts?: number };
      attempts = typeof parsed.attempts === 'number' ? parsed.attempts : 0;
    } catch {
      attempts = 0;
    }
  }
  const nextAttempts = attempts + 1;
  const payload =
    nextAttempts >= MAX_OTP_ATTEMPTS
      ? { attempts: 0, lockedUntil: Date.now() + LOCK_DURATION_MS }
      : { attempts: nextAttempts, lockedUntil: 0 };

  await db
    .prepare(
      'INSERT INTO app_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    .bind('setup_lock_state', JSON.stringify(payload))
    .run();
};

const clearSetupRateLimitD1 = async (db: D1DatabaseLike): Promise<void> => {
  await db
    .prepare('DELETE FROM app_config WHERE key = ?')
    .bind('setup_lock_state')
    .run();
};

const hasAnyAdminD1 = async (db: D1DatabaseLike): Promise<boolean> => {
  const row = await db
    .prepare('SELECT id FROM users WHERE role = ? LIMIT 1')
    .bind('admin')
    .first<{ id: string }>();
  return Boolean(row);
};

const getUserCountD1 = async (db: D1DatabaseLike): Promise<number> => {
  const row = await db
    .prepare('SELECT COUNT(*) AS count FROM users')
    .first<{ count: number }>();
  return row?.count ?? 0;
};

const listPublicUsersD1 = async (db: D1DatabaseLike): Promise<PublicUser[]> => {
  const { results } = await db
    .prepare(
      'SELECT id, username, role, totp_secret, last_used_step, failed_attempts, locked_until, token_version, created_at FROM users ORDER BY CASE WHEN role = ? THEN 0 ELSE 1 END, created_at ASC'
    )
    .bind('admin')
    .all<UserRow>();
  return results.map(toPublicUser);
};

const resolveAuthenticatedUserD1 = async (
  request: Request,
  env: Env
): Promise<UserRow | null> => {
  const token = getBearerToken(request);
  if (!token) return null;
  const signingSecret = await getSigningSecret(env);
  const payload = await verifyToken(token, signingSecret, 'session');
  if (!payload?.userId) return null;

  const user = await env.DB.prepare(
    'SELECT id, username, role, totp_secret, last_used_step, failed_attempts, locked_until, token_version, created_at FROM users WHERE id = ?'
  )
    .bind(payload.userId)
    .first<UserRow>();

  if (!user || user.role !== payload.role) return null;
  const currentVersion = user.token_version ?? 1;
  if (typeof payload.tv !== 'number' || payload.tv !== currentVersion) {
    return null;
  }
  return user;
};

const requireEditorOrAdminD1 = async (
  request: Request,
  env: Env
): Promise<{ user: UserRow } | { response: Response }> => {
  const configured = await hasAnyAdminD1(env.DB);
  if (!configured) {
    return {
      response: json(
        { error: 'Chưa thiết lập xác thực Authenticator cho quản trị viên.' },
        401
      ),
    };
  }
  const user = await resolveAuthenticatedUserD1(request, env);
  if (!user) {
    return {
      response: json(
        {
          error:
            'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng nhập mã OTP.',
        },
        401
      ),
    };
  }
  return { user };
};

const requireAdminOnlyD1 = async (
  request: Request,
  env: Env
): Promise<{ user: UserRow } | { response: Response }> => {
  const auth = await requireEditorOrAdminD1(request, env);
  if ('response' in auth) return auth;
  if (auth.user.role !== 'admin') {
    return {
      response: json(
        { error: 'Chỉ quản trị viên (Admin) mới có quyền thực hiện thao tác này.' },
        403
      ),
    };
  }
  return auth;
};

const seedEventsIfEmpty = async (db: D1DatabaseLike): Promise<void> => {
  const countRow = await db
    .prepare('SELECT COUNT(*) AS count FROM events')
    .first<{ count: number }>();
  if ((countRow?.count ?? 0) > 0) return;

  const statements: D1PreparedStatementLike[] = [];
  for (const evt of INITIAL_EVENTS_SEED) {
    statements.push(
      db
        .prepare(
          'INSERT OR IGNORE INTO events (id, date, title, location, theme_color) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(evt.id, evt.date, evt.title, evt.location, evt.themeColor)
    );
    evt.photos.forEach((photo, idx) => {
      statements.push(
        db
          .prepare(
            'INSERT OR IGNORE INTO photos (id, event_id, url, caption, sort_order) VALUES (?, ?, ?, ?, ?)'
          )
          .bind(photo.id, evt.id, photo.url, photo.caption, idx)
      );
    });
  }
  await db.batch(statements);
};

const listEventsD1 = async (db: D1DatabaseLike): Promise<SharedEvent[]> => {
  await seedEventsIfEmpty(db);
  const { results: eventRows } = await db
    .prepare(
      'SELECT id, date, title, location, theme_color FROM events ORDER BY date ASC'
    )
    .all<EventRow>();

  const { results: photoRows } = await db
    .prepare(
      'SELECT id, event_id, url, caption FROM photos ORDER BY sort_order ASC, created_at ASC'
    )
    .all<PhotoRow>();

  const photosByEvent = new Map<string, SharedEvent['photos']>();
  for (const p of photoRows) {
    const list = photosByEvent.get(p.event_id) ?? [];
    list.push({ id: p.id, url: p.url, caption: p.caption });
    photosByEvent.set(p.event_id, list);
  }

  return eventRows
    .map((row) => ({
      id: row.id,
      date: row.date,
      title: row.title,
      location: row.location,
      themeColor: row.theme_color,
      photos: photosByEvent.get(row.id) ?? [],
    }))
    .filter((evt) => evt.photos.length > 0);
};

const addPhotosD1 = async (
  db: D1DatabaseLike,
  input: AddPhotosInput
): Promise<{ events: SharedEvent[]; targetEventId: string }> => {
  const existing = await db
    .prepare('SELECT id FROM events WHERE date = ?')
    .bind(input.date)
    .first<{ id: string }>();

  let targetEventId: string;
  let startOrder = 0;

  if (existing) {
    targetEventId = existing.id;
    await db
      .prepare(
        'UPDATE events SET title = ?, location = ?, theme_color = ? WHERE id = ?'
      )
      .bind(input.title, input.location, input.themeColor, targetEventId)
      .run();

    const maxRow = await db
      .prepare(
        'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM photos WHERE event_id = ?'
      )
      .bind(targetEventId)
      .first<{ max_order: number }>();
    startOrder = (maxRow?.max_order ?? -1) + 1;
  } else {
    targetEventId = `evt-${input.date}-${generateRandomHex(4)}`;
    await db
      .prepare(
        'INSERT INTO events (id, date, title, location, theme_color) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        targetEventId,
        input.date,
        input.title,
        input.location,
        input.themeColor
      )
      .run();
  }

  const inserts = input.photos.map((photo, idx) =>
    db
      .prepare(
        'INSERT INTO photos (id, event_id, url, caption, sort_order) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(photo.id, targetEventId, photo.url, photo.caption, startOrder + idx)
  );
  await db.batch(inserts);

  const events = await listEventsD1(db);
  return { events, targetEventId };
};

let schemaInitialized = false;

const ensureSchemaD1 = async (db: D1DatabaseLike): Promise<void> => {
  if (schemaInitialized) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT 'Việt Nam',
        theme_color TEXT NOT NULL DEFAULT '#38bdf8',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        url TEXT NOT NULL,
        caption TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
      )`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_photos_event_order ON photos(event_id, sort_order, created_at)`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
        totp_secret TEXT NOT NULL,
        last_used_step INTEGER,
        failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0,
        token_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_admin ON users(role) WHERE role = 'admin'`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS app_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`
    ),
  ]);

  // Auto-migrate older users tables that were created before token_version was added
  try {
    await db
      .prepare(
        'ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1'
      )
      .run();
  } catch {
    // Column already exists
  }

  schemaInitialized = true;
};

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context;
  if (!env.DB) {
    return json(
      { error: 'Chưa cấu hình Cloudflare D1 binding (DB) trong wrangler.toml.' },
      500
    );
  }

  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return json({ error: 'Dữ liệu gửi lên vượt quá giới hạn kích thước cho phép.' }, 413);
  }

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  try {
    await ensureSchemaD1(env.DB);

    // GET /api/auth/status
    if (method === 'GET' && pathname === '/api/auth/status') {
      const configured = await hasAnyAdminD1(env.DB);
      const userCount = await getUserCountD1(env.DB);
      const user = configured
        ? await resolveAuthenticatedUserD1(request, env)
        : null;

      return json({
        configured,
        authenticated: Boolean(user),
        user: user ? toPublicUser(user) : null,
        hasMultipleUsers: userCount > 1,
        storageMode: 'cloudflare-d1',
      });
    }

    // POST /api/auth/setup/init
    if (method === 'POST' && pathname === '/api/auth/setup/init') {
      if (await hasAnyAdminD1(env.DB)) {
        return json(
          {
            error:
              'Authenticator đã được cài đặt trước đó. Vui lòng đăng nhập bằng OTP.',
          },
          409
        );
      }

      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const rawUsername =
        typeof body.username === 'string' && body.username.trim()
          ? body.username
          : 'admin';
      const checked = validateUsername(rawUsername);
      if (!checked.ok) {
        return json({ error: checked.error }, 400);
      }

      const secret = generateTotpSecret(20);
      const otpauthUri = buildOtpAuthUri(
        secret,
        checked.username,
        'Timeline Photo Showcase'
      );
      const signingSecret = await getSigningSecret(env);
      const setupToken = await signToken(
        {
          purpose: 'setup',
          exp: Date.now() + SETUP_TTL_MS,
          secret,
          username: checked.username,
        },
        signingSecret
      );
      return json({
        secret,
        otpauthUri,
        username: checked.username,
        setupToken,
      });
    }

    // POST /api/auth/setup/verify
    if (method === 'POST' && pathname === '/api/auth/setup/verify') {
      if (await hasAnyAdminD1(env.DB)) {
        return json(
          { error: 'Authenticator đã được cài đặt. Không thể ghi đè.' },
          409
        );
      }

      if (!(await checkSetupRateLimitD1(env.DB))) {
        return json(
          { error: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.' },
          429
        );
      }

      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const setupToken =
        typeof body.setupToken === 'string' ? body.setupToken : '';
      const code = typeof body.code === 'string' ? body.code : '';
      const signingSecret = await getSigningSecret(env);

      const pending = await verifyToken(setupToken, signingSecret, 'setup');
      if (!pending || !pending.secret) {
        await recordSetupFailureD1(env.DB);
        return json(
          { error: 'Phiên cài đặt đã hết hạn. Vui lòng tạo lại mã QR.' },
          400
        );
      }

      const check = await verifyTotpCode(pending.secret, code, { window: 1 });
      if (!check.valid || check.step === undefined) {
        await recordSetupFailureD1(env.DB);
        return json(
          {
            error:
              'Mã OTP 6 số chưa chính xác. Hãy kiểm tra đồng hồ thiết bị và thử lại.',
          },
          400
        );
      }

      const adminId = `usr-admin-${generateRandomHex(8)}`;
      const username = pending.username || 'admin';
      try {
        await env.DB.prepare(
          'INSERT INTO users (id, username, role, totp_secret, last_used_step, token_version) VALUES (?, ?, ?, ?, ?, 1)'
        )
          .bind(adminId, username, 'admin', pending.secret, check.step)
          .run();
      } catch {
        return json({ error: 'Authenticator đã được cài đặt trước đó.' }, 409);
      }

      await clearSetupRateLimitD1(env.DB);

      const token = await signToken(
        {
          purpose: 'session',
          exp: Date.now() + SESSION_TTL_MS,
          userId: adminId,
          username,
          role: 'admin',
          tv: 1,
        },
        signingSecret
      );

      return json({
        token,
        user: {
          id: adminId,
          username,
          role: 'admin',
          createdAt: new Date().toISOString(),
        } satisfies PublicUser,
      });
    }

    // POST /api/auth/login
    if (method === 'POST' && pathname === '/api/auth/login') {
      if (!(await hasAnyAdminD1(env.DB))) {
        return json({ error: 'Hệ thống chưa thiết lập Authenticator.' }, 400);
      }

      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const rawUsername =
        typeof body.username === 'string' ? normalizeUsername(body.username) : '';
      const code = typeof body.code === 'string' ? body.code : '';

      let user: UserRow | null = null;
      if (rawUsername) {
        user = await env.DB.prepare(
          'SELECT id, username, role, totp_secret, last_used_step, failed_attempts, locked_until, token_version, created_at FROM users WHERE username = ?'
        )
          .bind(rawUsername)
          .first<UserRow>();
      } else {
        const count = await getUserCountD1(env.DB);
        if (count === 1) {
          user = await env.DB.prepare(
            'SELECT id, username, role, totp_secret, last_used_step, failed_attempts, locked_until, token_version, created_at FROM users LIMIT 1'
          ).first<UserRow>();
        } else {
          return json(
            { error: 'Vui lòng nhập tên đăng nhập cùng mã OTP 6 số.' },
            400
          );
        }
      }

      if (!user) {
        return json({ error: GENERIC_LOGIN_ERROR }, 401);
      }

      const now = Date.now();
      if (user.locked_until > now) {
        return json(
          { error: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.' },
          429
        );
      }

      const check = await verifyTotpCode(user.totp_secret, code, {
        window: 1,
        lastUsedStep: user.last_used_step,
      });

      if (!check.valid || check.step === undefined) {
        const nextAttempts = (user.failed_attempts ?? 0) + 1;
        const lockedUntil =
          nextAttempts >= MAX_OTP_ATTEMPTS ? now + LOCK_DURATION_MS : 0;
        await env.DB.prepare(
          'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?'
        )
          .bind(
            nextAttempts >= MAX_OTP_ATTEMPTS ? 0 : nextAttempts,
            lockedUntil,
            user.id
          )
          .run();
        return json({ error: GENERIC_LOGIN_ERROR }, 401);
      }

      await env.DB.prepare(
        'UPDATE users SET last_used_step = ?, failed_attempts = 0, locked_until = 0 WHERE id = ?'
      )
        .bind(check.step, user.id)
        .run();

      const signingSecret = await getSigningSecret(env);
      const token = await signToken(
        {
          purpose: 'session',
          exp: now + SESSION_TTL_MS,
          userId: user.id,
          username: user.username,
          role: user.role,
          tv: user.token_version ?? 1,
        },
        signingSecret
      );
      return json({ token, user: toPublicUser(user) });
    }

    // POST /api/auth/logout (immediately revokes active Bearer sessions for this user)
    if (method === 'POST' && pathname === '/api/auth/logout') {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      await env.DB.prepare(
        'UPDATE users SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?'
      )
        .bind(auth.user.id)
        .run();
      return json({ ok: true });
    }

    // ------------------------------------------------------------------------
    // Admin-Only User Management (Editors + QR Code TOTP)
    // ------------------------------------------------------------------------
    if (method === 'GET' && pathname === '/api/users') {
      const auth = await requireAdminOnlyD1(request, env);
      if ('response' in auth) return auth.response;
      const users = await listPublicUsersD1(env.DB);
      return json({ users });
    }

    if (method === 'POST' && pathname === '/api/users') {
      const auth = await requireAdminOnlyD1(request, env);
      if ('response' in auth) return auth.response;

      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const checked = validateUsername(body.username);
      if (!checked.ok) {
        return json({ error: checked.error }, 400);
      }

      const secret = generateTotpSecret(20);
      const userId = `usr-editor-${generateRandomHex(8)}`;
      try {
        await env.DB.prepare(
          'INSERT INTO users (id, username, role, totp_secret, token_version) VALUES (?, ?, ?, ?, 1)'
        )
          .bind(userId, checked.username, 'editor', secret)
          .run();
      } catch {
        return json({ error: 'Tên đăng nhập này đã tồn tại.' }, 409);
      }

      const users = await listPublicUsersD1(env.DB);
      const created = users.find((u) => u.id === userId);
      const otpauthUri = buildOtpAuthUri(
        secret,
        checked.username,
        'Timeline Photo Showcase'
      );

      return json(
        {
          user: created,
          users,
          secret,
          otpauthUri,
        },
        201
      );
    }

    const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
    if (method === 'DELETE' && userMatch) {
      const auth = await requireAdminOnlyD1(request, env);
      if ('response' in auth) return auth.response;

      const targetId = decodeRouteParam(userMatch[1]);
      if (!targetId) {
        return json({ error: 'Mã tài khoản không hợp lệ.' }, 400);
      }

      const target = await env.DB.prepare(
        'SELECT id, role FROM users WHERE id = ?'
      )
        .bind(targetId)
        .first<{ id: string; role: UserRole }>();

      if (!target) {
        return json({ error: 'Không tìm thấy tài khoản.' }, 404);
      }
      if (target.role === 'admin') {
        return json(
          { error: 'Không thể xóa tài khoản quản trị viên chính.' },
          400
        );
      }

      await env.DB.prepare('DELETE FROM users WHERE id = ? AND role = ?')
        .bind(targetId, 'editor')
        .run();

      const users = await listPublicUsersD1(env.DB);
      return json({ users });
    }

    // ------------------------------------------------------------------------
    // Media Upload & Serving Routes (Cloudflare R2 + graceful inline fallback)
    // ------------------------------------------------------------------------
    const mediaMatch = pathname.match(/^\/api\/media\/([^/]+)$/);
    if (method === 'GET' && mediaMatch) {
      const key = decodeRouteParam(mediaMatch[1]);
      if (!key || !MEDIA_KEY_REGEX.test(key)) {
        return json({ error: 'Mã tệp ảnh không hợp lệ.' }, 400);
      }
      if (!env.PHOTOS_BUCKET) {
        return json({ error: 'Chưa cấu hình Cloudflare R2 bucket.' }, 404);
      }

      const object = await env.PHOTOS_BUCKET.get(key);
      if (!object || !object.body) {
        return json({ error: 'Không tìm thấy ảnh.' }, 404);
      }

      const etag = object.httpEtag;
      if (etag && request.headers.get('If-None-Match') === etag) {
        return new Response(null, {
          status: 304,
          headers: {
            ETag: etag,
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      const headers = new Headers();
      headers.set(
        'Content-Type',
        object.httpMetadata?.contentType || 'image/jpeg'
      );
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Referrer-Policy', 'no-referrer');
      if (etag) {
        headers.set('ETag', etag);
      }

      return new Response(object.body, { status: 200, headers });
    }

    if (method === 'POST' && pathname === '/api/media/upload') {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      const rawBuffer = await request.arrayBuffer();
      if (!rawBuffer || rawBuffer.byteLength === 0) {
        return json(
          { error: 'Vui lòng gửi dữ liệu ảnh hợp lệ (JPG, PNG hoặc WEBP).' },
          400
        );
      }
      if (rawBuffer.byteLength > MAX_MEDIA_UPLOAD_BYTES) {
        return json({ error: 'Ảnh vượt quá dung lượng tối đa 8MB.' }, 413);
      }

      const bytes = new Uint8Array(rawBuffer);
      const detected = detectImageFormat(bytes);
      if (!detected) {
        return json(
          { error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG hoặc WEBP.' },
          400
        );
      }

      const key = generateMediaKey(detected.ext);
      if (env.PHOTOS_BUCKET) {
        await env.PHOTOS_BUCKET.put(key, bytes, {
          httpMetadata: {
            contentType: detected.contentType,
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });
        return json({ url: `/api/media/${key}`, key }, 201);
      }

      // Graceful fallback if R2 bucket binding hasn't been added yet
      if (bytes.byteLength > 1_000_000) {
        return json(
          {
            error:
              'Ảnh vượt quá 1MB khi chưa gắn Cloudflare R2 (PHOTOS_BUCKET). Hãy tạo bucket R2 để tải ảnh dung lượng lớn.',
          },
          413
        );
      }
      const dataUrl = `data:${detected.contentType};base64,${bytesToBase64(bytes)}`;
      return json({ url: dataUrl, key: null }, 201);
    }

    // ------------------------------------------------------------------------
    // Events & Photos Routes
    // ------------------------------------------------------------------------
    if (method === 'GET' && pathname === '/api/events') {
      const events = await listEventsD1(env.DB);
      return json({ events });
    }

    if (method === 'POST' && pathname === '/api/events/photos') {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      const body = await request.json().catch(() => null);
      const parsed = validateAddPhotosPayload(body);
      if (!parsed.ok) {
        return json({ error: parsed.error }, 400);
      }
      const result = await addPhotosD1(env.DB, parsed.data);
      return json(result, 201);
    }

    if (method === 'POST' && pathname === '/api/events/reset') {
      const auth = await requireAdminOnlyD1(request, env);
      if ('response' in auth) return auth.response;

      const { results: existingPhotos } = await env.DB.prepare(
        'SELECT url FROM photos'
      ).all<{ url: string }>();

      await env.DB.batch([
        env.DB.prepare('DELETE FROM photos'),
        env.DB.prepare('DELETE FROM events'),
      ]);
      await cleanupR2MediaUrls(
        env.PHOTOS_BUCKET,
        existingPhotos.map((p) => p.url)
      );
      const events = await listEventsD1(env.DB);
      return json({ events });
    }

    const photoMatch = pathname.match(
      /^\/api\/events\/([^/]+)\/photos\/([^/]+)$/
    );
    if (method === 'PATCH' && photoMatch) {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      const eventId = decodeRouteParam(photoMatch[1]);
      const photoId = decodeRouteParam(photoMatch[2]);
      if (!eventId || !photoId) {
        return json({ error: 'Tham số đường dẫn không hợp lệ.' }, 400);
      }

      const body = (await request.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      if (!body || !isValidPhotoUrl(body.url)) {
        return json({ error: 'Đường dẫn ảnh không hợp lệ.' }, 400);
      }
      const nextUrl = body.url.trim();

      const existing = await env.DB.prepare(
        'SELECT url FROM photos WHERE id = ? AND event_id = ?'
      )
        .bind(photoId, eventId)
        .first<{ url: string }>();

      if (!existing) {
        return json({ error: 'Không tìm thấy ảnh cần cập nhật.' }, 404);
      }

      await env.DB.prepare(
        'UPDATE photos SET url = ? WHERE id = ? AND event_id = ?'
      )
        .bind(nextUrl, photoId, eventId)
        .run();

      if (existing.url && existing.url !== nextUrl) {
        await cleanupR2MediaUrls(env.PHOTOS_BUCKET, [existing.url]);
      }

      const events = await listEventsD1(env.DB);
      return json({ events });
    }

    if (method === 'DELETE' && photoMatch) {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      const eventId = decodeRouteParam(photoMatch[1]);
      const photoId = decodeRouteParam(photoMatch[2]);
      if (!eventId || !photoId) {
        return json({ error: 'Tham số đường dẫn không hợp lệ.' }, 400);
      }

      const totalPhotos = await env.DB.prepare(
        'SELECT COUNT(*) AS count FROM photos'
      ).first<{ count: number }>();
      if ((totalPhotos?.count ?? 0) <= 1) {
        const events = await listEventsD1(env.DB);
        return json({ events });
      }

      const photoRow = await env.DB.prepare(
        'SELECT url FROM photos WHERE id = ? AND event_id = ?'
      )
        .bind(photoId, eventId)
        .first<{ url: string }>();

      await env.DB.prepare('DELETE FROM photos WHERE id = ? AND event_id = ?')
        .bind(photoId, eventId)
        .run();

      if (photoRow?.url) {
        await cleanupR2MediaUrls(env.PHOTOS_BUCKET, [photoRow.url]);
      }

      const remaining = await env.DB.prepare(
        'SELECT COUNT(*) AS count FROM photos WHERE event_id = ?'
      )
        .bind(eventId)
        .first<{ count: number }>();
      if ((remaining?.count ?? 0) === 0) {
        await env.DB.prepare('DELETE FROM events WHERE id = ?')
          .bind(eventId)
          .run();
      }

      const events = await listEventsD1(env.DB);
      return json({ events });
    }

    const eventMatch = pathname.match(/^\/api\/events\/([^/]+)$/);
    if (method === 'DELETE' && eventMatch) {
      const auth = await requireEditorOrAdminD1(request, env);
      if ('response' in auth) return auth.response;

      const eventId = decodeRouteParam(eventMatch[1]);
      if (!eventId) {
        return json({ error: 'Mã sự kiện không hợp lệ.' }, 400);
      }

      const eventCount = await env.DB.prepare(
        'SELECT COUNT(*) AS count FROM events'
      ).first<{ count: number }>();
      if ((eventCount?.count ?? 0) > 1) {
        const { results: eventPhotos } = await env.DB.prepare(
          'SELECT url FROM photos WHERE event_id = ?'
        )
          .bind(eventId)
          .all<{ url: string }>();

        await env.DB.batch([
          env.DB.prepare('DELETE FROM photos WHERE event_id = ?').bind(eventId),
          env.DB.prepare('DELETE FROM events WHERE id = ?').bind(eventId),
        ]);
        await cleanupR2MediaUrls(
          env.PHOTOS_BUCKET,
          eventPhotos.map((p) => p.url)
        );
      }

      const events = await listEventsD1(env.DB);
      return json({ events });
    }

    return json({ error: 'Not found' }, 404);
  } catch (err) {
    console.error('Cloudflare D1 API error:', err);
    return json({ error: 'Lỗi máy chủ khi xử lý dữ liệu D1.' }, 500);
  }
};
