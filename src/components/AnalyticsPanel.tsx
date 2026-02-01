import { useGameStore } from '../store/gameStore';

export function AnalyticsPanel() {
  const analytics = useGameStore(s => s.analytics);
  const comboCount = useGameStore(s => s.comboCount);
  const maxCombo = useGameStore(s => s.maxCombo);

  const topCommands = Object.entries(analytics.commandCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const maxCount = topCommands[0]?.[1] ?? 1;

  return (
    <div className="analytics-panel">
      <div className="panel-header"><h3>Analytics</h3></div>
      <div className="analytics-stats">
        <div className="stat">
          <span className="stat-value">{analytics.keystrokes}</span>
          <span className="stat-label">Keystrokes</span>
        </div>
        <div className="stat">
          <span className="stat-value">{analytics.wpm}</span>
          <span className="stat-label">WPM</span>
        </div>
        <div className="stat">
          <span className="stat-value">{analytics.accuracy}%</span>
          <span className="stat-label">Accuracy</span>
        </div>
        <div className="stat">
          <span className="stat-value">{comboCount}</span>
          <span className="stat-label">Combo</span>
        </div>
      </div>
      <div className="command-bars">
        <h4>Command Frequency</h4>
        {topCommands.map(([cmd, count]) => (
          <div key={cmd} className="bar-row">
            <kbd>{cmd}</kbd>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(count / maxCount) * 100}%` }} />
            </div>
            <span className="bar-count">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
