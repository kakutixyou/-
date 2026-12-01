import { useState } from 'react';

export function useCharacterHistory<T>(initialValue: T) {
  const [past, setPast] = useState<T[]>([]);
  const [present, setPresent] = useState(initialValue);
  const [future, setFuture] = useState<T[]>([]);

  const commit = (next: T) => {
    setPast((items) => [...items.slice(-49), present]);
    setPresent(next);
    setFuture([]);
  };

  const undo = () => {
    if (!past.length) return;
    const previous = past[past.length - 1];
    setPast((items) => items.slice(0, -1));
    setFuture((items) => [present, ...items]);
    setPresent(previous);
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture((items) => items.slice(1));
    setPast((items) => [...items, present]);
    setPresent(next);
  };

  return { value: present, set: commit, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}
