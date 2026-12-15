// Pure Web Crypto RFC 6238 TOTP + HMAC-SHA256 stateless token utilities.
// Works identically in Node.js 22+ and Cloudflare Workers / Pages Functions.

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const generateRandomHex = (byteLength = 32): string => {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const generateTotpSecret = (byteLength = 20): string => {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

const base32Decode = (input: string): Uint8Array => {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(output);
};

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const generateTotpForCounter = async (
  secretBase32: string,
  counter: number
): Promise<string> => {
  const keyBytes = base32Decode(secretBase32);
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const hmac = new Uint8Array(
    await globalThis.crypto.subtle.sign('HMAC', cryptoKey, counterBuf)
  );
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, '0');
};

export const verifyTotpCode = async (
  secretBase32: string,
  rawCode: string,
  options?: { window?: number; lastUsedStep?: number | null }
): Promise<{ valid: boolean; step?: number }> => {
  const code = rawCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) {
    return { valid: false };
  }

  const windowSize = options?.window ?? 1;
  const lastUsedStep = options?.lastUsedStep ?? null;
  const currentStep = Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS);

  for (let offset = -windowSize; offset <= windowSize; offset++) {
    const candidateStep = currentStep + offset;
    if (lastUsedStep !== null && candidateStep <= lastUsedStep) {
      continue;
    }
    const expected = await generateTotpForCounter(secretBase32, candidateStep);
    if (constantTimeEqual(code, expected)) {
      return { valid: true, step: candidateStep };
    }
  }

  return { valid: false };
};

export const buildOtpAuthUri = (
  secretBase32: string,
  accountName = 'Admin',
  issuer = 'Timeline Photo Showcase'
): string => {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}`;
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
};

// Base64URL encoding helpers (runtime-agnostic)
const toBase64Url = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (str: string): Uint8Array | null => {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
};

const hmacSha256 = async (secret: string, message: string): Promise<string> => {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(
    await globalThis.crypto.subtle.sign('HMAC', key, textEncoder.encode(message))
  );
  return toBase64Url(sig);
};

export interface SignedPayload {
  purpose: 'session' | 'setup';
  exp: number;
  secret?: string;
  label?: string;
  userId?: string;
  username?: string;
  role?: 'admin' | 'editor';
  tv?: number;
}

export const signToken = async (
  payload: SignedPayload,
  signingKey: string
): Promise<string> => {
  const body = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const sig = await hmacSha256(signingKey, body);
  return `${body}.${sig}`;
};

export const verifyToken = async (
  token: string,
  signingKey: string,
  expectedPurpose: SignedPayload['purpose']
): Promise<SignedPayload | null> => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [body, sig] = parts;
  const expectedSig = await hmacSha256(signingKey, body);
  if (!constantTimeEqual(sig, expectedSig)) return null;

  const decodedBytes = fromBase64Url(body);
  if (!decodedBytes) return null;

  try {
    const parsed = JSON.parse(textDecoder.decode(decodedBytes)) as SignedPayload;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.purpose !== expectedPurpose) return null;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
};
