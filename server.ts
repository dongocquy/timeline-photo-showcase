import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildOtpAuthUri,
  generateRandomHex,
  generateTotpSecret,
  signToken,
  verifyToken,
  verifyTotpCode,
} from './shared/totp.ts';
import {
  detectImageFormat,
  generateMediaKey,
  MAX_MEDIA_UPLOAD_BYTES,
  MEDIA_KEY_REGEX,
} from './shared/media.ts';
import {
  isValidPhotoUrl,
  validateAddPhotosPayload,
  validateUsername,
  type PublicUser,
} from './shared/validation.ts';
import { localStore, type UserRecord } from './server/localStore.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const SETUP_TTL_MS = 10 * 60 * 1000;

const envSessionSecret = process.env.SESSION_SECRET?.trim() ?? '';
const SIGNING_SECRET =
  envSessionSecret.length >= 16 ? envSessionSecret : generateRandomHex(32);

// Bounded in-memory rate limiter for OTP setup & login attempts
const OTP_RATE_WINDOW_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 8;
const RATE_MAP_MAX_ENTRIES = 2000;
const otpAttempts = new Map<string, { count: number; resetAt: number }>();

const GENERIC_LOGIN_ERROR =
  'Tên đăng nhập hoặc mã OTP không đúng (hoặc mã đã được sử dụng).';

const pruneExpiredRateLimits = (now: number): void => {
  for (const [k, v] of otpAttempts.entries()) {
    if (now > v.resetAt) {
      otpAttempts.delete(k);
    }
  }
  if (otpAttempts.size >= RATE_MAP_MAX_ENTRIES) {
    const excess = otpAttempts.size - RATE_MAP_MAX_ENTRIES + 1;
    let removed = 0;
    for (const k of otpAttempts.keys()) {
      otpAttempts.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
};

const checkRateLimit = (key: string): boolean => {
  const now = Date.now();
  const entry = otpAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    if (otpAttempts.size >= RATE_MAP_MAX_ENTRIES) {
      pruneExpiredRateLimits(now);
    }
    otpAttempts.set(key, { count: 1, resetAt: now + OTP_RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= OTP_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
};

const clearRateLimit = (key: string): void => {
  otpAttempts.delete(key);
};

interface AuthedRequest extends Request {
  currentUser?: UserRecord;
}

const extractBearerToken = (req: Request): string => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice('Bearer '.length).trim();
};

const resolveAuthenticatedUser = async (
  req: Request
): Promise<UserRecord | null> => {
  const token = extractBearerToken(req);
  if (!token) return null;
  const payload = await verifyToken(token, SIGNING_SECRET, 'session');
  if (!payload?.userId) return null;
  // Always check DB so deleted/revoked editors or logged-out sessions lose access immediately
  const user = localStore.findUserById(payload.userId);
  if (!user || user.role !== payload.role) return null;
  if (typeof payload.tv !== 'number' || payload.tv !== user.tokenVersion) {
    return null;
  }
  return user;
};

const toPublicUser = (u: UserRecord): PublicUser => ({
  id: u.id,
  username: u.username,
  role: u.role,
  createdAt: u.createdAt,
});

const requireEditorOrAdmin = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!localStore.hasAnyAdmin()) {
    res.status(401).json({
      error: 'Chưa thiết lập xác thực Authenticator cho quản trị viên.',
    });
    return;
  }

  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng nhập mã OTP.',
    });
    return;
  }

  req.currentUser = user;
  next();
};

const requireAdminOnly = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireEditorOrAdmin(req, res, () => {
    if (req.currentUser?.role !== 'admin') {
      res.status(403).json({
        error: 'Chỉ quản trị viên (Admin) mới có quyền thực hiện thao tác này.',
      });
      return;
    }
    next();
  });
};

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (no X-Frame-Options so iframe preview stays functional)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Prevent caching of sensitive API responses (allow immutable caching for public GET /api/media/*)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' && req.path.startsWith('/media/')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.use(express.json({ limit: '15mb' }));

  // --------------------------------------------------------------------------
  // Auth Routes (First-run Admin TOTP Setup + Multi-User OTP Login + Logout)
  // --------------------------------------------------------------------------
  app.get('/api/auth/status', async (req: Request, res: Response) => {
    const configured = localStore.hasAnyAdmin();
    const userCount = localStore.getUserCount();
    const user = configured ? await resolveAuthenticatedUser(req) : null;

    res.json({
      configured,
      authenticated: Boolean(user),
      user: user ? toPublicUser(user) : null,
      hasMultipleUsers: userCount > 1,
      storageMode: 'local-json',
    });
  });

  app.post('/api/auth/setup/init', async (req: Request, res: Response) => {
    if (localStore.hasAnyAdmin()) {
      res.status(409).json({
        error: 'Authenticator đã được cài đặt trước đó. Vui lòng đăng nhập bằng mã OTP.',
      });
      return;
    }

    const rawUsername =
      typeof req.body?.username === 'string' && req.body.username.trim()
        ? req.body.username
        : 'admin';
    const checked = validateUsername(rawUsername);
    if (!checked.ok) {
      res.status(400).json({ error: checked.error });
      return;
    }

    const secret = generateTotpSecret(20);
    const otpauthUri = buildOtpAuthUri(
      secret,
      checked.username,
      'Timeline Photo Showcase'
    );

    const setupToken = await signToken(
      {
        purpose: 'setup',
        exp: Date.now() + SETUP_TTL_MS,
        secret,
        username: checked.username,
      },
      SIGNING_SECRET
    );

    res.json({
      secret,
      otpauthUri,
      username: checked.username,
      setupToken,
    });
  });

  app.post('/api/auth/setup/verify', async (req: Request, res: Response) => {
    if (localStore.hasAnyAdmin()) {
      res.status(409).json({
        error: 'Authenticator đã được cài đặt. Không thể ghi đè.',
      });
      return;
    }

    const setupRateKey = `setup:${req.ip || 'local'}`;
    if (!checkRateLimit(setupRateKey)) {
      res.status(429).json({
        error: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
      });
      return;
    }

    const setupToken =
      typeof req.body?.setupToken === 'string' ? req.body.setupToken : '';
    const code = typeof req.body?.code === 'string' ? req.body.code : '';

    const pending = await verifyToken(setupToken, SIGNING_SECRET, 'setup');
    if (!pending || !pending.secret) {
      res.status(400).json({
        error: 'Phiên cài đặt đã hết hạn. Vui lòng tạo lại mã QR.',
      });
      return;
    }

    const check = await verifyTotpCode(pending.secret, code, { window: 1 });
    if (!check.valid || check.step === undefined) {
      res.status(400).json({
        error: 'Mã OTP 6 số chưa chính xác. Hãy kiểm tra đồng hồ thiết bị và thử lại.',
      });
      return;
    }

    const created = localStore.createFirstAdmin({
      username: pending.username || 'admin',
      totpSecret: pending.secret,
      createdAt: new Date().toISOString(),
      lastUsedStep: check.step,
    });

    if (!created) {
      res.status(409).json({
        error: 'Authenticator đã được cài đặt trước đó.',
      });
      return;
    }

    clearRateLimit(setupRateKey);

    const sessionToken = await signToken(
      {
        purpose: 'session',
        exp: Date.now() + SESSION_TTL_MS,
        userId: created.id,
        username: created.username,
        role: created.role,
        tv: created.tokenVersion,
      },
      SIGNING_SECRET
    );

    res.json({
      token: sessionToken,
      user: toPublicUser(created),
    });
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    if (!localStore.hasAnyAdmin()) {
      res.status(400).json({
        error: 'Hệ thống chưa thiết lập Authenticator.',
      });
      return;
    }

    const rawUsername =
      typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const rateKey = `login:${req.ip || 'local'}:${rawUsername.toLowerCase() || '_single'}`;

    if (!checkRateLimit(rateKey)) {
      res.status(429).json({
        error: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
      });
      return;
    }

    let user: UserRecord | null = null;
    if (rawUsername) {
      user = localStore.findUserByUsername(rawUsername);
    } else {
      user = localStore.getSingleUserIfOnlyOne();
      if (!user) {
        res.status(400).json({
          error: 'Vui lòng nhập tên đăng nhập cùng mã OTP 6 số.',
        });
        return;
      }
    }

    if (!user) {
      res.status(401).json({ error: GENERIC_LOGIN_ERROR });
      return;
    }

    const now = Date.now();
    if (user.lockedUntil > now) {
      res.status(429).json({
        error: 'Thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
      });
      return;
    }

    const check = await verifyTotpCode(user.totpSecret, code, {
      window: 1,
      lastUsedStep: user.lastUsedStep,
    });

    if (!check.valid || check.step === undefined) {
      localStore.recordFailedOtpAttempt(
        user.id,
        OTP_MAX_ATTEMPTS,
        OTP_RATE_WINDOW_MS
      );
      res.status(401).json({ error: GENERIC_LOGIN_ERROR });
      return;
    }

    clearRateLimit(rateKey);
    localStore.recordSuccessfulOtpLogin(user.id, check.step);

    const sessionToken = await signToken(
      {
        purpose: 'session',
        exp: now + SESSION_TTL_MS,
        userId: user.id,
        username: user.username,
        role: user.role,
        tv: user.tokenVersion,
      },
      SIGNING_SECRET
    );

    res.json({
      token: sessionToken,
      user: toPublicUser(user),
    });
  });

  app.post(
    '/api/auth/logout',
    requireEditorOrAdmin,
    (req: AuthedRequest, res: Response) => {
      if (req.currentUser) {
        localStore.incrementTokenVersion(req.currentUser.id);
      }
      res.json({ ok: true });
    }
  );

  // --------------------------------------------------------------------------
  // Admin-Only User Management (Add / List / Revoke Editors with TOTP QR)
  // --------------------------------------------------------------------------
  app.get('/api/users', requireAdminOnly, (_req: Request, res: Response) => {
    res.json({ users: localStore.listUsersPublic() });
  });

  app.post('/api/users', requireAdminOnly, (req: Request, res: Response) => {
    const checked = validateUsername(req.body?.username);
    if (!checked.ok) {
      res.status(400).json({ error: checked.error });
      return;
    }

    const secret = generateTotpSecret(20);
    const created = localStore.createEditor(checked.username, secret);
    if (!created.ok) {
      res.status(409).json({ error: created.error });
      return;
    }

    const otpauthUri = buildOtpAuthUri(
      secret,
      created.user.username,
      'Timeline Photo Showcase'
    );

    res.status(201).json({
      user: created.user,
      users: localStore.listUsersPublic(),
      secret,
      otpauthUri,
    });
  });

  app.delete(
    '/api/users/:userId',
    requireAdminOnly,
    (req: Request, res: Response) => {
      const userId = String(req.params.userId || '');
      const result = localStore.deleteEditor(userId);
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ users: result.users });
    }
  );

  // --------------------------------------------------------------------------
  // Media Upload & Serving Routes (Local disk in dev, Cloudflare R2 in prod)
  // --------------------------------------------------------------------------
  app.post(
    '/api/media/upload',
    requireEditorOrAdmin,
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp'],
      limit: '8mb',
    }),
    (req: Request, res: Response) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
          error: 'Vui lòng gửi dữ liệu ảnh hợp lệ (JPG, PNG hoặc WEBP).',
        });
        return;
      }
      if (req.body.length > MAX_MEDIA_UPLOAD_BYTES) {
        res.status(413).json({
          error: 'Ảnh vượt quá dung lượng tối đa 8MB.',
        });
        return;
      }

      const detected = detectImageFormat(new Uint8Array(req.body));
      if (!detected) {
        res.status(400).json({
          error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG hoặc WEBP.',
        });
        return;
      }

      const key = generateMediaKey(detected.ext);
      localStore.saveMediaFile(key, new Uint8Array(req.body));
      res.status(201).json({
        url: `/api/media/${key}`,
        key,
      });
    }
  );

  app.get('/api/media/:key', (req: Request, res: Response) => {
    const key = String(req.params.key || '');
    if (!MEDIA_KEY_REGEX.test(key)) {
      res.status(400).json({ error: 'Mã tệp ảnh không hợp lệ.' });
      return;
    }

    const file = localStore.readMediaFile(key);
    if (!file) {
      res.status(404).json({ error: 'Không tìm thấy ảnh.' });
      return;
    }

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.bytes);
  });

  // --------------------------------------------------------------------------
  // Events & Photos Routes (Editor + Admin can manage photos; Admin can reset)
  // --------------------------------------------------------------------------
  app.get('/api/events', (_req: Request, res: Response) => {
    const events = localStore.listEvents();
    res.json({ events });
  });

  app.post(
    '/api/events/photos',
    requireEditorOrAdmin,
    (req: Request, res: Response) => {
      const parsed = validateAddPhotosPayload(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }

      const result = localStore.addPhotosToEvent(parsed.data);
      res.status(201).json(result);
    }
  );

  app.patch(
    '/api/events/:eventId/photos/:photoId',
    requireEditorOrAdmin,
    (req: Request, res: Response) => {
      const eventId = String(req.params.eventId || '');
      const photoId = String(req.params.photoId || '');
      const rawUrl = req.body?.url;
      if (!isValidPhotoUrl(rawUrl)) {
        res.status(400).json({ error: 'Đường dẫn ảnh không hợp lệ.' });
        return;
      }

      const result = localStore.updatePhotoUrl(eventId, photoId, rawUrl.trim());
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      res.json({ events: result.events });
    }
  );

  app.delete(
    '/api/events/:eventId/photos/:photoId',
    requireEditorOrAdmin,
    (req: Request, res: Response) => {
      const eventId = String(req.params.eventId || '');
      const photoId = String(req.params.photoId || '');
      const events = localStore.deletePhoto(eventId, photoId);
      res.json({ events });
    }
  );

  app.delete(
    '/api/events/:eventId',
    requireEditorOrAdmin,
    (req: Request, res: Response) => {
      const eventId = String(req.params.eventId || '');
      const events = localStore.deleteEvent(eventId);
      res.json({ events });
    }
  );

  app.post(
    '/api/events/reset',
    requireAdminOnly,
    (_req: Request, res: Response) => {
      const events = localStore.resetEvents();
      res.json({ events });
    }
  );

  // --------------------------------------------------------------------------
  // Frontend Serving (Vite middleware in dev, static dist/ in production)
  // --------------------------------------------------------------------------
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.resolve(distDir, 'index.html');
  const isDevMode =
    process.env.NODE_ENV === 'development' || !fs.existsSync(distIndex);

  if (isDevMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
