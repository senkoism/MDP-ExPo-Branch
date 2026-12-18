import { PRODI_TAGS } from './constants';
import type { ProdiTag } from '../types/user';

/**
 * Digits 5 and 6 of the 10-digit NPM map to the student's prodi.
 * Confirmed codes: 20=MJ, 21=AK, 24=SI, 25=IF, 27=TE, 28=DK.
 */
export const PRODI_BY_CODE: Readonly<Record<string, ProdiTag>> = {
  '20': 'MJ',
  '21': 'AK',
  '24': 'SI',
  '25': 'IF',
  '27': 'TE',
  '28': 'DK',
};

export function prodiFromNpm(npm?: string): ProdiTag | undefined {
  if (!npm || !/^\d{10}$/.test(npm)) return undefined;
  const code = npm.slice(4, 6);
  return PRODI_BY_CODE[code];
}

export function normalizeProdiTag(raw: string): ProdiTag | undefined {
  const upper = raw.trim().replace(/^#+/, '').toUpperCase();
  return PRODI_TAGS.find((tag) => tag === upper);
}

export interface DerivePostProdiTagsInput {
  authorProdi?: ProdiTag;
  collaboratorProdis: Array<ProdiTag | undefined>;
  manualProdiTags?: ProdiTag[];
}

export function derivePostProdiTags({
  authorProdi,
  collaboratorProdis,
  manualProdiTags = [],
}: DerivePostProdiTagsInput): ProdiTag[] {
  const set = new Set<ProdiTag>();
  if (authorProdi) set.add(authorProdi);
  for (const prodi of collaboratorProdis) {
    if (prodi) set.add(prodi);
  }
  for (const prodi of manualProdiTags) {
    if (PRODI_TAGS.includes(prodi)) set.add(prodi);
  }
  return Array.from(set);
}

