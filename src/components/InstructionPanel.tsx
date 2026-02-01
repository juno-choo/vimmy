import { useGameStore } from '../store/gameStore';

export function InstructionPanel() {
  const level = useGameStore(s => s.currentLevel);
  const hintsShown = useGameStore(s => s.hintsShown);
  const showNextHint = useGameStore(s => s.showNextHint);
  const keystrokes = useGameStore(s => s.analytics.keystrokes);

  return (
    <div className="instruction-panel">
      <div className="panel-header">
        <span className="level-badge">{level.group} — {level.id}</span>
        <h3>{level.title}</h3>
      </div>
      <div className="objective">{level.objective}</div>

      <div className="commands-section">
        <h4>New Commands</h4>
        <div className="command-list">
          {level.newCommands.map(c => (
            <span key={c} className="command-badge new">{c}</span>
          ))}
          {level.newCommands.length === 0 && <span className="muted">Review level</span>}
        </div>
        <h4>Allowed Commands</h4>
        <div className="command-list">
          {level.allowedCommands.map(c => (
            <span key={c} className="command-badge">{c}</span>
          ))}
        </div>
      </div>

      <div className="hints-section">
        {level.hints.slice(0, hintsShown).map((h, i) => (
          <div key={i} className="hint">💡 {h}</div>
        ))}
        {hintsShown < level.hints.length && (
          <button className="hint-btn" onClick={showNextHint}>Show hint</button>
        )}
      </div>

      <div className="stats-mini">
        Keystrokes: {keystrokes} | ⭐ ≤{level.starThresholds[0]} for 3 stars
      </div>
    </div>
  );
}
