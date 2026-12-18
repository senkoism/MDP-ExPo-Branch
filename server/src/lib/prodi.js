export const PRODI_BY_CODE = Object.freeze({
  '20': 'MJ',
  '21': 'AK',
  '24': 'SI',
  '25': 'IF',
  '27': 'TE',
  '28': 'DK',
});

export const VALID_PRODI_TAGS = Object.freeze(['SI', 'TE', 'DK', 'IF', 'MJ', 'AK']);

/**
 * Derive prodi code from a 10-digit NPM (digits 5 and 6).
 * Returns undefined if invalid or unknown code.
 */
export function prodiFromNpm(npm) {
  if (typeof npm !== 'string' || !/^\d{10}$/.test(npm)) {
    return undefined;
  }
  return PRODI_BY_CODE[npm.slice(4, 6)];
}

