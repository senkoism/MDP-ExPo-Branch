import { useEffect, useState } from 'react';

const STORAGE_KEY = 'mdp-sidebar';

function getInitialSidebar(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'expanded';
  } catch {
    return false;
  }
}

export function useSidebar() {
  const [expanded, setExpanded] = useState<boolean>(getInitialSidebar);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, expanded ? 'expanded' : 'collapsed');
    } catch {
      // Ignore storage errors
    }
  }, [expanded]);

  const toggle = () => setExpanded((prev) => !prev);

  return { expanded, setExpanded, toggle };
}

