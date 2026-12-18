import type { PostMedia, PostType } from '../types/post';

export interface DerivePostTypeInput {
  media: Pick<PostMedia, 'resourceType'>[];
  links: string[];
}

/**
 * Derives post type automatically in strict priority order:
 * 1. PDF -> 'paper'
 * 2. else any entry in links -> 'app'
 * 3. else video -> 'video'
 * 4. else images -> 'photo'
 */
export function derivePostType({ media, links }: DerivePostTypeInput): PostType {
  if (media.some((item) => item.resourceType === 'raw')) {
    return 'paper';
  }
  if (links.some((url) => url.trim().length > 0)) {
    return 'app';
  }
  if (media.some((item) => item.resourceType === 'video')) {
    return 'video';
  }
  if (media.some((item) => item.resourceType === 'image')) {
    return 'photo';
  }
  return 'app';
}
