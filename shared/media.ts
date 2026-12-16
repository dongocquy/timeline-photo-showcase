import { generateRandomHex } from './totp.ts';

export const MAX_MEDIA_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB per uploaded photo
export const MEDIA_KEY_REGEX = /^[a-zA-Z0-9_-]{8,96}\.(jpg|png|webp)$/;

export interface DetectedImageFormat {
  ext: 'jpg' | 'png' | 'webp';
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

/**
 * Inspects actual binary magic headers so spoofed Content-Type headers
 * (e.g. HTML/SVG/scripts disguised as image/jpeg) are strictly rejected.
 */
export const detectImageFormat = (
  bytes: Uint8Array
): DetectedImageFormat | null => {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png' };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', contentType: 'image/webp' };
  }

  return null;
};

export const contentTypeFromMediaKey = (
  key: string
): 'image/jpeg' | 'image/png' | 'image/webp' | null => {
  if (!MEDIA_KEY_REGEX.test(key)) return null;
  if (key.endsWith('.jpg')) return 'image/jpeg';
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.webp')) return 'image/webp';
  return null;
};

export const generateMediaKey = (ext: DetectedImageFormat['ext']): string =>
  `img-${Date.now()}-${generateRandomHex(12)}.${ext}`;

export const extractMediaKeyFromUrl = (url: string): string | null => {
  if (typeof url !== 'string') return null;
  const prefix = '/api/media/';
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length).trim();
  return MEDIA_KEY_REGEX.test(key) ? key : null;
};

export const bytesToBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    for (let j = 0; j < chunk.length; j++) {
      binary += String.fromCharCode(chunk[j]);
    }
  }
  return btoa(binary);
};
