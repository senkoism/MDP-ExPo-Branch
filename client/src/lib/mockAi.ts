import { LIMITS } from './constants';

export interface AiDraftInput {
  context: string;
  title?: string;
  description?: string;
}

export interface AiDraftOutput {
  title: string;
  description: string;
  tags: string[];
}

const KNOWN_TAGS = ['if', 'si', 'dkv', 'te', 'mj', 'ak', 'web', 'react', 'iot', 'uiux', 'riset', 'mdp'];

/**
 * Mock AI draft generator (replaced by POST /posts/ai-draft in Phase 7).
 * Include "[fail]" in context to trigger the simulated failure path for testing.
 */
export async function generateDraft(input: AiDraftInput): Promise<AiDraftOutput> {
  await new Promise((resolve) => window.setTimeout(resolve, 800));

  const trimmed = input.context.trim();
  if (trimmed.toLowerCase().includes('[fail]')) {
    throw new Error('AI service unavailable');
  }

  const firstSentence = trimmed.split(/[.!?\n]/)[0]?.trim() || trimmed;
  const rawTitle = firstSentence.length > 4 ? firstSentence : input.title?.trim() || 'Proyek Mahasiswa MDP';
  const title = rawTitle.slice(0, LIMITS.titleMax);

  const description =
    `${trimmed}\n\nDikembangkan oleh mahasiswa Universitas MDP sebagai bagian dari eksplorasi dan kolaborasi karya kampus.`.slice(
      0,
      LIMITS.descriptionMax
    );

  const lower = trimmed.toLowerCase();
  const matchedTags = KNOWN_TAGS.filter((t) => lower.includes(t));
  const tags = Array.from(new Set([...matchedTags, 'mdp', 'karya'])).slice(0, LIMITS.tagsMax);

  return { title, description, tags };
}

