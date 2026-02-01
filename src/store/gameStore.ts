import { create } from 'zustand';
import { VimState } from '../engine/VimState';
import type { VimStateSnapshot } from '../engine/types';
import { levels } from '../levels/registry';
import type { Level } from '../levels/types';
import { validateLevel, getStars } from '../levels/validator';

interface Analytics {
  keystrokes: number;
  startTime: number;
  commandCounts: Record<string, number>;
  correctMoves: number;
  totalMoves: number;
  wpm: number;
  accuracy: number;
}

interface LevelProgress {
  stars: number;
  completed: boolean;
  bestKeystrokes: number;
}

interface GameState {
  // Engine
  engine: VimState;
  snapshot: VimStateSnapshot;

  // Level
  currentLevelIndex: number;
  currentLevel: Level;
  levelComplete: boolean;
  levelStars: number;

  // Analytics
  analytics: Analytics;
  comboCount: number;
  maxCombo: number;

  // Progress
  progress: Record<string, LevelProgress>;

  // Hints
  hintsShown: number;

  // Actions
  processKey: (key: string) => void;
  loadLevel: (index: number) => void;
  nextLevel: () => void;
  resetLevel: () => void;
  showNextHint: () => void;
}

function loadProgress(): Record<string, LevelProgress> {
  try {
    const saved = localStorage.getItem('vim-quest-progress');
    return saved ? JSON.parse(saved) : {};
  } catch { return {}; }
}

function saveProgress(progress: Record<string, LevelProgress>): void {
  try { localStorage.setItem('vim-quest-progress', JSON.stringify(progress)); } catch {}
}

const initialLevel = levels[0];
const initialEngine = new VimState(initialLevel.initialBuffer, initialLevel.initialCursor);

export const useGameStore = create<GameState>((set, get) => ({
  engine: initialEngine,
  snapshot: initialEngine.snapshot(),
  currentLevelIndex: 0,
  currentLevel: initialLevel,
  levelComplete: false,
  levelStars: 0,
  analytics: { keystrokes: 0, startTime: Date.now(), commandCounts: {}, correctMoves: 0, totalMoves: 0, wpm: 0, accuracy: 100 },
  comboCount: 0,
  maxCombo: 0,
  progress: loadProgress(),
  hintsShown: 0,

  processKey(key: string) {
    const { engine, currentLevel, levelComplete, analytics, comboCount, maxCombo } = get();
    if (levelComplete) return;

    const prevSnapshot = engine.snapshot();
    const snapshot = engine.processKey(key);

    // Track analytics
    const newKeystrokes = analytics.keystrokes + 1;
    const elapsed = (Date.now() - analytics.startTime) / 1000 / 60; // minutes
    const wpm = elapsed > 0 ? Math.round(newKeystrokes / 5 / elapsed) : 0;

    // Determine if move was useful (state changed)
    const changed = JSON.stringify(prevSnapshot.buffer) !== JSON.stringify(snapshot.buffer)
      || prevSnapshot.cursor.line !== snapshot.cursor.line
      || prevSnapshot.cursor.col !== snapshot.cursor.col
      || prevSnapshot.mode !== snapshot.mode;

    const newCorrect = analytics.correctMoves + (changed ? 1 : 0);
    const newTotal = analytics.totalMoves + 1;

    const cmdKey = key.length === 1 ? key : key;
    const newCounts = { ...analytics.commandCounts };
    newCounts[cmdKey] = (newCounts[cmdKey] || 0) + 1;

    const newCombo = changed ? comboCount + 1 : 0;
    const newMaxCombo = Math.max(maxCombo, newCombo);

    const newAnalytics: Analytics = {
      keystrokes: newKeystrokes,
      startTime: analytics.startTime,
      commandCounts: newCounts,
      correctMoves: newCorrect,
      totalMoves: newTotal,
      wpm,
      accuracy: newTotal > 0 ? Math.round((newCorrect / newTotal) * 100) : 100,
    };

    // Check win
    const won = validateLevel(currentLevel, snapshot);

    if (won) {
      const stars = getStars(newKeystrokes, currentLevel.starThresholds);
      const progress = { ...get().progress };
      const prev = progress[currentLevel.id];
      if (!prev || stars > prev.stars || newKeystrokes < prev.bestKeystrokes) {
        progress[currentLevel.id] = {
          stars: Math.max(stars, prev?.stars ?? 0),
          completed: true,
          bestKeystrokes: Math.min(newKeystrokes, prev?.bestKeystrokes ?? Infinity),
        };
        saveProgress(progress);
      }
      set({ snapshot, analytics: newAnalytics, comboCount: newCombo, maxCombo: newMaxCombo, levelComplete: true, levelStars: stars, progress });
    } else {
      set({ snapshot, analytics: newAnalytics, comboCount: newCombo, maxCombo: newMaxCombo });
    }
  },

  loadLevel(index: number) {
    const level = levels[index];
    if (!level) return;
    const engine = new VimState(level.initialBuffer, level.initialCursor);
    set({
      engine,
      snapshot: engine.snapshot(),
      currentLevelIndex: index,
      currentLevel: level,
      levelComplete: false,
      levelStars: 0,
      analytics: { keystrokes: 0, startTime: Date.now(), commandCounts: {}, correctMoves: 0, totalMoves: 0, wpm: 0, accuracy: 100 },
      comboCount: 0,
      maxCombo: 0,
      hintsShown: 0,
    });
  },

  nextLevel() {
    const { currentLevelIndex } = get();
    if (currentLevelIndex < levels.length - 1) {
      get().loadLevel(currentLevelIndex + 1);
    }
  },

  resetLevel() {
    get().loadLevel(get().currentLevelIndex);
  },

  showNextHint() {
    set(s => ({ hintsShown: Math.min(s.hintsShown + 1, s.currentLevel.hints.length) }));
  },
}));
