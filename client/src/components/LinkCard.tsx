import { ExternalLink, FileText, GitBranch, Link as LinkIcon } from 'lucide-react';

export interface LinkCardProps {
  kind: 'repo' | 'project' | 'paper';
  url: string;
  title?: string;
  subtitle?: string;
}

function getLabel(
  kind: LinkCardProps['kind'],
  url: string,
  title?: string,
  subtitle?: string
): { primary: string; secondary: string } {
  if (kind === 'paper') {
    return {
      primary: title || 'Dokumen.pdf',
      secondary: subtitle || 'PDF · Buka di tab baru',
    };
  }
  try {
    const parsed = new URL(url);
    if (kind === 'repo') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const repoName = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parsed.hostname;
      return { primary: repoName, secondary: url };
    }
    return { primary: parsed.hostname, secondary: url };
  } catch {
    return { primary: title || url, secondary: url };
  }
}

export function LinkCard({ kind, url, title, subtitle }: LinkCardProps) {
  const { primary, secondary } = getLabel(kind, url, title, subtitle);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="relative z-10 flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-3 transition-colors duration-150 hover:bg-[var(--soft)]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--soft)] text-[var(--text)]">
        {kind === 'repo' ? (
          <GitBranch className="h-5 w-5" />
        ) : kind === 'paper' ? (
          <FileText className="h-5 w-5" />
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
