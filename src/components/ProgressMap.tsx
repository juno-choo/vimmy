import { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { levels } from '../levels/registry';

export function ProgressMap() {
  const currentLevelIndex = useGameStore(s => s.currentLevelIndex);
  const loadLevel = useGameStore(s => s.loadLevel);
  const progress = useGameStore(s => s.progress);
  const currentLevel = levels[currentLevelIndex];
  const [pickerOpen, setPickerOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [pickerOpen]);

  if (!currentLevel) return null;

  const isUnlocked = (idx: number) => idx === 0 || progress[levels[idx - 1]?.id]?.completed;

  // Group levels for the picker
  const groups: { group: string; items: { idx: number; id: string; title: string }[] }[] = [];
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i];
    const last = groups[groups.length - 1];
    if (last && last.group === lv.group) {
      last.items.push({ idx: i, id: lv.id, title: lv.title });
    } else {
      groups.push({ group: lv.group, items: [{ idx: i, id: lv.id, title: lv.title }] });
    }
  }

  return (
    <div className="progress-map-bar" ref={popupRef}>
      <button
        className="progress-nav-btn"
        disabled={currentLevelIndex <= 0}
        onClick={() => loadLevel(currentLevelIndex - 1)}
        aria-label="Previous level"
      >
        {'<'}
      </button>
      <button className="progress-level-btn" onClick={() => setPickerOpen(o => !o)}>
        <span className="progress-group">{currentLevel.group}</span>
        <span className="progress-sep">—</span>
        <span className="progress-level">Level {currentLevel.id}: {currentLevel.title}</span>
      </button>
      <button
        className="progress-nav-btn"
        disabled={currentLevelIndex >= levels.length - 1}
        onClick={() => loadLevel(currentLevelIndex + 1)}
        aria-label="Next level"
      >
        {'>'}
      </button>

      {pickerOpen && (
        <div className="level-picker-popup">
          {groups.map(g => (
            <div key={g.group}>
              <div className="picker-group-label">{g.group}</div>
              {g.items.map(item => {
                const unlocked = isUnlocked(item.idx);
                const completed = !!progress[item.id]?.completed;
                const current = item.idx === currentLevelIndex;
                return (
                  <button
                    key={item.id}
                    className={`picker-item${completed ? ' completed' : ''}${current ? ' current' : ''}${!unlocked ? ' locked' : ''}`}
                    disabled={!unlocked}
                    onClick={() => { loadLevel(item.idx); setPickerOpen(false); }}
                  >
                    {completed ? '✓ ' : !unlocked ? '🔒 ' : ''}{item.id}: {item.title}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
