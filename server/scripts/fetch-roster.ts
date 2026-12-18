import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { env } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(__dirname, '../data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'students.csv');

const lookupItemSchema = z.object({
  id: z.string(),
  value: z.string(),
});

const lookupResponseSchema = z.object({
  response: z.enum(['true', 'false']),
  message: z.array(z.union([lookupItemSchema, z.array(z.unknown())])),
});

function extractStudentName(value: string, npm: string): string {
  const trimmed = value.trim();
  const suffix = `(${npm})`;
  if (trimmed.endsWith(suffix)) {
    return trimmed.slice(0, -suffix.length).trim();
  }
  return trimmed.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function run(): Promise<void> {
  if (!env.npmLookupUrl) {
    console.error('NPM_LOOKUP_URL is not configured.');
    process.exit(1);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let rawText: string;
  try {
    const res = await fetch(env.npmLookupUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    rawText = await res.text();
  } finally {
    clearTimeout(timer);
  }

  const parsedJson: unknown = JSON.parse(rawText);
  const validated = lookupResponseSchema.parse(parsedJson);

  const byNpm = new Map<string, string>();
  let totalEntries = 0;

  for (const item of validated.message) {
    if (Array.isArray(item)) continue;
    totalEntries += 1;
    const npm = item.id.trim();
    const name = extractStudentName(item.value, npm);
    if (!npm || !name) continue;
    if (!byNpm.has(npm)) {
      byNpm.set(npm, name);
    }
  }

  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const lines = ['name,npm'];
  for (const [npm, name] of byNpm.entries()) {
    lines.push(`${escapeCsvCell(name)},${escapeCsvCell(npm)}`);
  }

  await fs.writeFile(OUTPUT_FILE, `${lines.join('\n')}\n`, 'utf8');
  console.log(`Fetched ${totalEntries} entries, wrote ${byNpm.size} unique rows to server/data/students.csv`);
}

run().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('Failed to fetch roster:', message);
  process.exit(1);
});

