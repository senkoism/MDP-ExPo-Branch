import type { ProdiTag } from '../types/user';

/**
 * Digits 5 and 6 of the 10-digit NPM map to the student's prodi.
 * Confirmed codes: 20=MJ, 21=AK, 24=SI, 25=IF, 27=TE, 28=DKV.
 */
export const PRODI_BY_CODE: Readonly<Record<string, ProdiTag>> = {
  '20': 'MJ',
  '21': 'AK',
  '24': 'SI',
  '25': 'IF',
  '27': 'TE',
  '28': 'DKV',
};

export function prodiFromNpm(npm?: string): ProdiTag | undefined {
  if (!npm || !/^\d{10}$/.test(npm)) return undefined;
  const code = npm.slice(4, 6);
  return PRODI_BY_CODE[code];
}

