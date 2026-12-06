import { useMemo, useRef, type ReactNode } from 'react';
import { useColumns } from '../hooks/useColumns';

export interface MasonryGridProps<T> {
  items: T[];
  getKey: (item: T) => string;
  getAspect: (item: T) => number;
  renderItem: (item: T) => ReactNode;
}

export function MasonryGrid<T>({
  items,
  getKey,
  getAspect,
  renderItem,
}: MasonryGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const columnCount = useColumns(containerRef);

  const columns = useMemo(() => {
    const cols: T[][] = Array.from({ length: columnCount }, () => []);
    const heights: number[] = Array.from({ length: columnCount }, () => 0);

    for (const item of items) {
      let minIndex = 0;
      for (let i = 1; i < heights.length; i += 1) {
        if (heights[i] < heights[minIndex]) {
          minIndex = i;
        }
      }
      cols[minIndex].push(item);
      const aspect = Math.max(0.4, getAspect(item));
      heights[minIndex] += 1 / aspect;
    }

    return cols;
  }, [items, columnCount, getAspect]);

  return (
    <div ref={containerRef} className="flex items-start gap-2">
      {columns.map((col, idx) => (
        <div key={idx} className="flex min-w-0 flex-1 flex-col gap-2">
          {col.map((item) => (
            <div key={getKey(item)}>{renderItem(item)}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

