import { useEffect, useState, type RefObject } from 'react';

export function useColumns(containerRef: RefObject<HTMLElement | null>): number {
  const [columns, setColumns] = useState<number>(2);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = (width: number) => {
      if (width >= 900) {
        setColumns(4);
      } else if (width >= 560) {
        setColumns(3);
      } else {
        setColumns(2);
      }
    };

    update(el.clientWidth);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        update(entry.contentRect.width);
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  return columns;
}

