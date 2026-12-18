export type PostType = 'app' | 'photo' | 'video' | 'paper';

export interface DerivePostTypeMediaItem {
  resourceType: 'image' | 'video' | 'raw';
}

export interface DerivePostTypeInput {
  media?: DerivePostTypeMediaItem[];
  links?: string[];
}

/**
 * Derive post type from media and links:
 * 1. PDF (raw) -> 'paper'
 * 2. Any non-empty link -> 'app'
 * 3. Video -> 'video'
 * 4. Images (or fallback) -> 'photo'
 */
export function derivePostType({ media = [], links = [] }: DerivePostTypeInput): PostType {
  if (media.some((item) => item.resourceType === 'raw')) {
    return 'paper';
  }
  if (links.some((url) => typeof url === 'string' && url.trim().length > 0)) {
    return 'app';
  }
  if (media.some((item) => item.resourceType === 'video')) {
    return 'video';
  }
  return 'photo';
}

