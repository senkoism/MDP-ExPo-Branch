import { Link } from 'react-router-dom';
import { PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { formatTag } from '../lib/utils';
import { CampusCard } from './CampusCard';
import { Badge } from './ui/badge';

export function RightRail() {
  return (
    <div className="sticky top-5 flex flex-col gap-4">
      <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
        <h2 className="font-heading text-[20px] font-bold text-[var(--text)]">
          {UI_STRINGS.rails.exploreProdi}
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRODI_TAGS.map((prodi) => (
            <Link
              key={prodi}
              to={`/explore?tags=${prodi.toLowerCase()}`}
              className="rounded-full"
            >
              <Badge variant="soft" className="hover:bg-[var(--hi)] hover:text-[var(--on-hi)]">
                {formatTag(prodi)}
              </Badge>
            </Link>
          ))}
        </div>
      </div>

      <CampusCard />

      <p className="px-1 text-[13px] text-[var(--muted)]">
        {UI_STRINGS.copyright}
      </p>
    </div>
  );
}
