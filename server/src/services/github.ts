import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const GITHUB_TIMEOUT_MS = 5000;
const GITHUB_REPO_RE = /^https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i;

const githubApiResponseSchema = z.object({
  full_name: z.string(),
  description: z.string().nullable(),
  stargazers_count: z.number(),
  forks_count: z.number(),
  language: z.string().nullable(),
  html_url: z.string(),
  updated_at: z.string(),
});

export interface GitHubRepoInfo {
  fullName: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  htmlUrl: string;
  updatedAt: string;
}

export function extractGitHubOwnerRepo(url: string): { owner: string; repo: string } | null {
  const match = GITHUB_REPO_RE.exec(url.trim());
  if (!match || !match[1] || !match[2]) return null;
  return { owner: match[1], repo: match[2] };
}

export async function fetchGitHubRepoInfo(repoUrl: string): Promise<GitHubRepoInfo> {
  const parsed = extractGitHubOwnerRepo(repoUrl);
  if (!parsed) {
    throw new AppError(404, 'Link repository GitHub tidak ditemukan');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);

  let rawJson: unknown;
  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'mdp-expo',
          ...(env.githubToken ? { Authorization: `Bearer ${env.githubToken}` } : {}),
        },
        signal: controller.signal,
      }
    );

    if (res.status === 404) {
      throw new AppError(404, 'Info repo tidak tersedia');
    }
    if (!res.ok) {
      throw new AppError(503, 'Info repo tidak tersedia');
    }

    rawJson = await res.json();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(503, 'Info repo tidak tersedia');
  } finally {
    clearTimeout(timer);
  }

  const validated = githubApiResponseSchema.safeParse(rawJson);
  if (!validated.success) {
    throw new AppError(503, 'Info repo tidak tersedia');
  }

  return {
    fullName: validated.data.full_name,
    description: validated.data.description,
    stars: validated.data.stargazers_count,
    forks: validated.data.forks_count,
    language: validated.data.language,
    htmlUrl: validated.data.html_url,
    updatedAt: validated.data.updated_at,
  };
}

