import type { PostMedia, PostType } from '../types/post';

export interface DerivePostTypeInput {
  media: Pick<PostMedia, 'resourceType'>[];
  repoUrl?: string;
  projectUrl?: string;
}

/**
 * Derives post type automatically in strict priority order:
 * 1. PDF -> 'paper'
 * 2. else repoUrl or projectUrl -> 'app'
 * 3. else video -> 'video'
 * 4. else images -> 'photo'
 */
export function derivePostType({
  media,
  repoUrl,
  projectUrl,
}: DerivePostTypeInput): PostType {
  if (media.some((item) => item.resourceType === 'raw')) {
    return 'paper';
  }
  if (repoUrl?.trim() || projectUrl?.trim()) {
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

