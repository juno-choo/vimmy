import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export function useKeyCapture() {
  const processKey = useGameStore(s => s.processKey);
  const mode = useGameStore(s => s.snapshot.mode);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't capture if user is in an input element
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      e.preventDefault();

      let key = e.key;
      // Normalize
      if (key === 'Esc') key = 'Escape';

      // Only pass single chars, Escape, Backspace, Enter, Delete, Tab
      if (key.length === 1 || ['Escape', 'Backspace', 'Enter', 'Delete', 'Tab'].includes(key)) {
        processKey(key);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [processKey, mode]);
}
