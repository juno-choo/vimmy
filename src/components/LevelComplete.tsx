import { useGameStore } from '../store/gameStore';
import { StarRating } from './StarRating';

export function LevelComplete() {
  const levelComplete = useGameStore(s => s.levelComplete);
  const levelStars = useGameStore(s => s.levelStars);
  const analytics = useGameStore(s => s.analytics);
  const currentLevel = useGameStore(s => s.currentLevel);
  const currentLevelIndex = useGameStore(s => s.currentLevelIndex);
  const nextLevel = useGameStore(s => s.nextLevel);
  const resetLevel = useGameStore(s => s.resetLevel);

  if (!levelComplete) return null;

  return (
    <div className="modal-overlay">
      <div className="level-complete-modal">
        <h2>Level Complete!</h2>
        <p className="level-title">{currentLevel.title}</p>
        <StarRating stars={levelStars} />
        <div className="completion-stats">
          <div>Keystrokes: {analytics.keystrokes}</div>
          <div>Accuracy: {analytics.accuracy}%</div>
          <div>WPM: {analytics.wpm}</div>
        </div>
        <div className="modal-actions">
          <button onClick={resetLevel}>Retry</button>
          {currentLevelIndex < 29 && (
            <button className="primary" onClick={nextLevel}>Next Level</button>
          )}
        </div>
      </div>
    </div>
  );
}
