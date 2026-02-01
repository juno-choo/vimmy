import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';

type SpriteState = 'idle' | 'run' | 'jump' | 'celebrate' | 'stumble';

export function SpriteCharacter() {
  const [spriteState, setSpriteState] = useState<SpriteState>('idle');
  const keystrokes = useGameStore(s => s.analytics.keystrokes);
  const comboCount = useGameStore(s => s.comboCount);
  const levelComplete = useGameStore(s => s.levelComplete);

  useEffect(() => {
    if (levelComplete) {
      setSpriteState('celebrate');
      return;
    }
    if (keystrokes === 0) {
      setSpriteState('idle');
      return;
    }
    if (comboCount === 0) {
      setSpriteState('stumble');
    } else if (comboCount >= 3) {
      setSpriteState('jump');
    } else {
      setSpriteState('run');
    }
    const t = setTimeout(() => setSpriteState('idle'), 400);
    return () => clearTimeout(t);
  }, [keystrokes, comboCount, levelComplete]);

  const faces: Record<SpriteState, string> = {
    idle: '(• ◡ •)',
    run: '(• ᗜ •)ᕗ',
    jump: '\\(★ ᗜ ★)/',
    celebrate: '\\(★ ▽ ★)/',
    stumble: '(• _ •)...',
  };

  return (
    <div className={`sprite-character sprite-${spriteState}`}>
      <div className="sprite-face">{faces[spriteState]}</div>
      <div className="sprite-label">{spriteState}</div>
    </div>
  );
}
