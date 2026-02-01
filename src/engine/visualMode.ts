import type { Cursor, Mode } from './types';
import { orderCursors } from './cursor';
import { Buffer } from './buffer';

export interface VisualSelection {
  start: Cursor;
  end: Cursor;
  mode: 'visual' | 'visual-line';
}

export function getVisualRange(
  start: Cursor,
  end: Cursor,
  mode: 'visual' | 'visual-line',
  buffer: Buffer
): { startLine: number; startCol: number; endLine: number; endCol: number; linewise: boolean } {
  const [s, e] = orderCursors(start, end);
  if (mode === 'visual-line') {
    return {
      startLine: s.line,
      startCol: 0,
      endLine: e.line,
      endCol: buffer.getLine(e.line).length - 1,
      linewise: true,
    };
  }
  return {
    startLine: s.line,
    startCol: s.col,
    endLine: e.line,
    endCol: e.col,
    linewise: false,
  };
}

export function isInVisualSelection(
  line: number,
  col: number,
  start: Cursor,
  end: Cursor,
  mode: 'visual' | 'visual-line',
  buffer: Buffer
): boolean {
  const range = getVisualRange(start, end, mode, buffer);
  if (mode === 'visual-line') {
    return line >= range.startLine && line <= range.endLine;
  }
  if (line < range.startLine || line > range.endLine) return false;
  if (range.startLine === range.endLine) {
    return col >= range.startCol && col <= range.endCol;
  }
  if (line === range.startLine) return col >= range.startCol;
  if (line === range.endLine) return col <= range.endCol;
  return true;
}
