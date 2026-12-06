import { formatTag } from '../lib/utils';
import { Badge } from './ui/badge';

export interface TagChipProps {
  tag: string;
  selected?: boolean;
  onClick?: () => void;
  raw?: boolean;
}

export function TagChip({ tag, selected = false, onClick, raw = false }: TagChipProps) {
  const formatted = raw ? tag : formatTag(tag);

  if (!onClick) {
    return <Badge variant={selected ? 'hi' : 'soft'}>{formatted}</Badge>;
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="cursor-pointer rounded-full focus-visible:outline-none"
    >
      <Badge variant={selected ? 'hi' : 'soft'}>{formatted}</Badge>
    </button>
  );
}

