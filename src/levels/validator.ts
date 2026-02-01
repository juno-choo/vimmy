import type { Level } from './types';
import type { VimStateSnapshot } from '../engine/types';

export function validateLevel(level: Level, state: VimStateSnapshot): boolean {
  // Check buffer matches
  if (state.buffer.length !== level.goalBuffer.length) return false;
  for (let i = 0; i < level.goalBuffer.length; i++) {
    if (state.buffer[i] !== level.goalBuffer[i]) return false;
  }
  // Check cursor if specified
  if (level.goalCursor) {
    if (state.cursor.line !== level.goalCursor.line) return false;
    if (state.cursor.col !== level.goalCursor.col) return false;
  }
  return true;
}

export function getStars(keystrokes: number, thresholds: [number, number, number]): number {
  if (keystrokes <= thresholds[0]) return 3;
  if (keystrokes <= thresholds[1]) return 2;
  if (keystrokes <= thresholds[2]) return 1;
  return 1; // always at least 1 star for completing
}
