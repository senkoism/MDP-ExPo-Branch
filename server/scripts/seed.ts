import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { Student } from '../src/models/Student.js';

interface StudentSeedRow {
  name: string;
  npm: string;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH = path.resolve(__dirname, '../data/students.csv');

const DUMMY_STUDENTS: StudentSeedRow[] = [
  { name: 'Ari El', npm: '2428250001' },
  { name: 'Dewi Sari', npm: '2428280002' },
  { name: 'Raka Putra', npm: '2428240003' },
  { name: 'Budi Santoso', npm: '2428270004' },
  { name: 'Sinta Wijaya', npm: '2428200005' },
  { name: 'Andi Pratama', npm: '2428210006' },
  { name: 'Nadia Putri', npm: '2428250007' },
  { name: 'Fajar Hidayat', npm: '2428280008' },
];

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch ?? '';
    }
  }
  cells.push(current.trim());
  return cells;
}

function loadRowsFromCsv(filePath: string): { rows: StudentSeedRow[]; skippedLines: number[] } {
  const content = fs.readFileSync(filePath, 'utf8');
  const rawLines = content.split(/\r?\n/);
  const rows: StudentSeedRow[] = [];
  const skippedLines: number[] = [];

  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const lineNumber = idx + 1;
    const trimmed = (rawLines[idx] ?? '').trim();
    if (!trimmed) continue;

    const cells = parseCsvLine(trimmed);
    if (
      lineNumber === 1 &&
      cells[0]?.toLowerCase() === 'name' &&
      cells[1]?.toLowerCase() === 'npm'
    ) {
      continue;
    }

    if (cells.length !== 2) {
      skippedLines.push(lineNumber);
      continue;
    }

    const name = cells[0] ?? '';
    const npm = cells[1] ?? '';
    if (!name || !/^\d{10}$/.test(npm)) {
      skippedLines.push(lineNumber);
      continue;
    }

    rows.push({ name, npm });
  }

  return { rows, skippedLines };
}

async function run(): Promise<void> {
  await connectDB();

  let source: 'dummy' | 'csv' = 'dummy';
  let rows: StudentSeedRow[] = DUMMY_STUDENTS;
  let skippedLines: number[] = [];

  if (fs.existsSync(CSV_PATH)) {
    source = 'csv';
    const parsed = loadRowsFromCsv(CSV_PATH);
    rows = parsed.rows;
    skippedLines = parsed.skippedLines;
  }

  let inserted = 0;
  let updated = 0;

  for (const entry of rows) {
    const result = await Student.updateOne(
      { npm: entry.npm },
      { $set: { name: entry.name, npm: entry.npm } },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      inserted += 1;
    } else if (result.modifiedCount > 0) {
      updated += 1;
    }
  }

  console.log(
    `Seed (${source}) complete: inserted=${inserted}, updated=${updated}, skipped=${skippedLines.length}`
  );
  if (skippedLines.length > 0) {
    console.log(`Skipped line numbers: ${skippedLines.join(', ')}`);
  }
}

run()
  .catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Seed failed:', message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

