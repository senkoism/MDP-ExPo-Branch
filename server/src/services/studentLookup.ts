import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const LOOKUP_TIMEOUT_MS = 5000;

const lookupItemSchema = z.object({
  id: z.string(),
  value: z.string(),
});

const lookupResponseSchema = z.object({
  response: z.enum(['true', 'false']),
  message: z.array(z.union([lookupItemSchema, z.array(z.unknown())])),
});

export interface StudentLookupResult {
  name: string;
  npm: string;
}

function extractStudentName(value: string, npm: string): string {
  const trimmed = value.trim();
  const suffix = `(${npm})`;
  if (trimmed.endsWith(suffix)) {
    return trimmed.slice(0, -suffix.length).trim();
  }
  return trimmed.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

/**
 * Look up a single 10-digit NPM via NPM_LOOKUP_URL.
 * Returns { name, npm } if found, or null if not found.
 * Throws 503 AppError on timeout, network error, or invalid response shape.
 */
export async function lookupStudentByNpm(npm: string): Promise<StudentLookupResult | null> {
  if (!env.npmLookupUrl) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);

  let rawText: string;
  try {
    const res = await fetch(env.npmLookupUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ term: npm }).toString(),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new AppError(503, 'Layanan verifikasi NPM sedang tidak tersedia');
    }

    rawText = await res.text();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(503, 'Layanan verifikasi NPM sedang tidak tersedia');
  } finally {
    clearTimeout(timer);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AppError(503, 'Layanan verifikasi NPM sedang tidak tersedia');
  }

  const validated = lookupResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(503, 'Layanan verifikasi NPM sedang tidak tersedia');
  }

  if (validated.data.response === 'false') {
    return null;
  }

  const exact = validated.data.message.find(
    (item): item is z.infer<typeof lookupItemSchema> =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      item.id.trim() === npm
  );

  if (!exact) {
    return null;
  }

  const name = extractStudentName(exact.value, npm);
  if (!name) {
    throw new AppError(503, 'Layanan verifikasi NPM sedang tidak tersedia');
  }

  return { name, npm };
}

