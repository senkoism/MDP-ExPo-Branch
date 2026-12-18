export type ProdiTag = 'SI' | 'TE' | 'DK' | 'IF' | 'MJ' | 'AK';

export const PRODI_BY_CODE: Readonly<Record<string, ProdiTag>> = Object.freeze({
  '20': 'MJ',
  '21': 'AK',
  '24': 'SI',
  '25': 'IF',
  '27': 'TE',
  '28': 'DK',
});

export const VALID_PRODI_TAGS: readonly ProdiTag[] = Object.freeze([
  'SI',
  'TE',
  'DK',
  'IF',
  'MJ',
  'AK',
]);

/**
 * Derive prodi code from a 10-digit NPM (digits 5 and 6).
 * Returns undefined if invalid or unknown code.
 */
export function prodiFromNpm(npm?: string): ProdiTag | undefined {
  if (typeof npm !== 'string' || !/^\d{10}$/.test(npm)) {
    return undefined;
  }
  return PRODI_BY_CODE[npm.slice(4, 6)];
}

export function normalizeProdiTag(raw: string): ProdiTag | undefined {
  const upper = raw.trim().replace(/^#+/, '').toUpperCase();
  return VALID_PRODI_TAGS.find((tag) => tag === upper);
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
    if (VALID_PRODI_TAGS.includes(prodi)) set.add(prodi);
  }
  return Array.from(set);
}

