import { ExternalLink, Globe, Mail } from 'lucide-react';
import { CAMPUS } from '../lib/constants';

export function CampusCard() {
  return (
    <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
      <h2 className="font-heading text-[20px] font-bold text-[var(--text)]">
        {CAMPUS.name}
      </h2>
      <p className="mt-1 text-[14px] text-[var(--muted)]">{CAMPUS.line}</p>

      {/* Section: Tautan */}
      <div className="mt-4">
        <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          {CAMPUS.linksTitle}
        </h3>
        <div className="flex flex-col">
          {CAMPUS.links.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[40px] items-center gap-2.5 rounded-[12px] px-2 -mx-2 transition-colors duration-150 hover:bg-[var(--soft)]"
            >
              <Globe className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
              <span className="text-[15px] font-semibold text-[var(--text)]">
                {item.label}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-[var(--muted)]">
                {item.host}
              </span>
              <ExternalLink className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      {/* Section: Hubungi dan ikuti */}
      <div className="mt-4">
        <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          {CAMPUS.contactsTitle}
        </h3>
        <div className="flex flex-col">
          {CAMPUS.contacts.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target={item.isEmail ? undefined : '_blank'}
              rel={item.isEmail ? undefined : 'noopener noreferrer'}
              className="flex h-[40px] items-center gap-2.5 rounded-[12px] px-2 -mx-2 transition-colors duration-150 hover:bg-[var(--soft)]"
            >
              {item.isEmail ? (
                <Mail className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
              ) : (
                <ExternalLink className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
              )}
              <span className="text-[15px] font-semibold text-[var(--text)]">
                {item.label}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-[var(--muted)]">
                {item.handle}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

