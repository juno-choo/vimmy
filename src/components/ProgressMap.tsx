import { useGameStore } from '../store/gameStore';
import { levels } from '../levels/registry';

export function ProgressMap() {
  const progress = useGameStore(s => s.progress);
  const currentLevelIndex = useGameStore(s => s.currentLevelIndex);
  const loadLevel = useGameStore(s => s.loadLevel);

  const groups: Record<string, typeof levels> = {};
  levels.forEach((l, i) => {
    if (!groups[l.group]) groups[l.group] = [];
    groups[l.group].push(l);
  });

  return (
    <div className="progress-map">
      <div className="panel-header"><h3>Progress</h3></div>
      <div className="level-groups">
        {Object.entries(groups).map(([group, groupLevels]) => (
          <div key={group} className="level-group">
            <div className="group-label">{group}</div>
            <div className="group-levels">
              {groupLevels.map(level => {
                const idx = levels.indexOf(level);
                const prog = progress[level.id];
                const isCurrent = idx === currentLevelIndex;
                const unlocked = idx === 0 || progress[levels[idx - 1]?.id]?.completed;
                return (
                  <button
                    key={level.id}
                    className={`level-node ${isCurrent ? 'current' : ''} ${prog?.completed ? 'completed' : ''} ${!unlocked ? 'locked' : ''}`}
                    onClick={() => unlocked && loadLevel(idx)}
                    disabled={!unlocked}
                    title={level.title}
                  >
                    <span className="level-num">{level.id}</span>
                    {prog?.completed && (
                      <span className="stars">{'★'.repeat(prog.stars)}{'☆'.repeat(3 - prog.stars)}</span>
                    )}
                    {!unlocked && <span className="lock">🔒</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
