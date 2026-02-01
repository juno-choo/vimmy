import { useGameStore } from '../store/gameStore';

export function ComboCounter() {
  const comboCount = useGameStore(s => s.comboCount);

  if (comboCount < 2) return null;

  const scale = Math.min(1 + comboCount * 0.05, 1.8);
  const glow = comboCount >= 15 ? 'combo-fire' : comboCount >= 10 ? 'combo-gold' : comboCount >= 5 ? 'combo-silver' : '';

  return (
    <div className={`combo-counter ${glow}`} style={{ transform: `scale(${scale})` }}>
      <span className="combo-number">{comboCount}</span>
      <span className="combo-label">COMBO</span>
    </div>
  );
}
