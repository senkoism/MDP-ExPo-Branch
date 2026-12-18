import { ExternalLink, FileText, GitBranch, Link as LinkIcon } from 'lucide-react';
import { isGitHubRepoUrl } from '../lib/validators';

export interface LinkCardProps {
  url: string;
  kind?: 'paper';
  title?: string;
  subtitle?: string;
}

function getLinkMeta(
  url: string,
  kind?: 'paper',
  title?: string,
  subtitle?: string
): { isRepo: boolean; primary: string; secondary: string } {
  if (kind === 'paper') {
    return {
      isRepo: false,
      primary: title || 'Dokumen.pdf',
      secondary: subtitle || 'PDF · Buka di tab baru',
    };
  }

  const isRepo = isGitHubRepoUrl(url);
  try {
    const parsed = new URL(url);
    if (isRepo) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const repoName = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parsed.hostname;
      return { isRepo: true, primary: repoName, secondary: url };
    }
    return { isRepo: false, primary: parsed.hostname, secondary: url };
  } catch {
    return { isRepo: false, primary: title || url, secondary: url };
  }
}

export function LinkCard({ url, kind, title, subtitle }: LinkCardProps) {
  const { isRepo, primary, secondary } = getLinkMeta(url, kind, title, subtitle);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="relative z-10 flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-3 transition-colors duration-150 hover:bg-[var(--soft)]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--soft)] text-[var(--text)]">
        {kind === 'paper' ? (
          <FileText className="h-5 w-5" />
        ) : isRepo ? (
          <GitBranch className="h-5 w-5" />
        ) : (
          <LinkIcon className="h-5 w-5" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-[var(--text)]">{primary}</p>
        <p className="truncate text-[14px] text-[var(--muted)]">{secondary}</p>
      </div>
      <ExternalLink className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
    </a>
  );
}
