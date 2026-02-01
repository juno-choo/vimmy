import type { Cursor, Mode } from './types';
import { Buffer } from './buffer';

export function clampCursor(cursor: Cursor, buffer: Buffer, mode: Mode): Cursor {
  let line = Math.max(0, Math.min(cursor.line, buffer.lineCount() - 1));
  const lineLen = buffer.getLine(line).length;
  const maxCol = mode === 'insert' ? lineLen : Math.max(0, lineLen - 1);
  let col = Math.max(0, Math.min(cursor.col, maxCol));
  return { line, col };
}

export function cursorEqual(a: Cursor, b: Cursor): boolean {
  return a.line === b.line && a.col === b.col;
}

export function cursorBefore(a: Cursor, b: Cursor): boolean {
  return a.line < b.line || (a.line === b.line && a.col < b.col);
}

export function orderCursors(a: Cursor, b: Cursor): [Cursor, Cursor] {
  return cursorBefore(a, b) ? [a, b] : [b, a];
}
