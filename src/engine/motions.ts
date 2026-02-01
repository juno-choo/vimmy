import type { Cursor } from './types';
import { Buffer } from './buffer';

export type MotionResult = { cursor: Cursor; linewise?: boolean; inclusive?: boolean };
export type MotionFn = (buffer: Buffer, cursor: Cursor, count: number) => MotionResult;

function isWordChar(ch: string): boolean {
  return /\w/.test(ch);
}

function isPunctuation(ch: string): boolean {
  return !isWordChar(ch) && ch !== ' ' && ch !== '\t' && ch.length > 0;
}

function charClass(ch: string): number {
  if (ch === ' ' || ch === '\t' || ch === '') return 0;
  if (isWordChar(ch)) return 1;
  return 2;
}

export const motions: Record<string, MotionFn> = {
  h(buf, cur, count) {
    return { cursor: { line: cur.line, col: Math.max(0, cur.col - count) } };
  },
  l(buf, cur, count) {
    const max = Math.max(0, buf.getLine(cur.line).length - 1);
    return { cursor: { line: cur.line, col: Math.min(max, cur.col + count) } };
  },
  j(buf, cur, count) {
    const line = Math.min(buf.lineCount() - 1, cur.line + count);
    return { cursor: { line, col: cur.col }, linewise: true };
  },
  k(buf, cur, count) {
    const line = Math.max(0, cur.line - count);
    return { cursor: { line, col: cur.col }, linewise: true };
  },
  w(buf, cur, count) {
    let { line, col } = cur;
    for (let i = 0; i < count; i++) {
      const text = buf.getLine(line);
      if (col >= text.length) {
        if (line < buf.lineCount() - 1) { line++; col = 0; }
        continue;
      }
      const startClass = charClass(text[col]);
      // skip current word class
      while (col < text.length && charClass(text[col]) === startClass) col++;
      // skip whitespace
      while (col < text.length && (text[col] === ' ' || text[col] === '\t')) col++;
      if (col >= text.length && line < buf.lineCount() - 1) {
        line++;
        col = 0;
        // skip leading whitespace on new line
        const nl = buf.getLine(line);
        while (col < nl.length && (nl[col] === ' ' || nl[col] === '\t')) col++;
      }
    }
    return { cursor: { line, col } };
  },
  b(buf, cur, count) {
    let { line, col } = cur;
    for (let i = 0; i < count; i++) {
      if (col === 0) {
        if (line > 0) {
          line--;
          col = Math.max(0, buf.getLine(line).length - 1);
        }
        continue;
      }
      const text = buf.getLine(line);
      col--;
      // skip whitespace backwards
      while (col > 0 && (text[col] === ' ' || text[col] === '\t')) col--;
      const cls = charClass(text[col]);
      while (col > 0 && charClass(text[col - 1]) === cls) col--;
    }
    return { cursor: { line, col } };
  },
  e(buf, cur, count) {
    let { line, col } = cur;
    for (let i = 0; i < count; i++) {
      const text = buf.getLine(line);
      col++;
      if (col >= text.length) {
        if (line < buf.lineCount() - 1) {
          line++;
          col = 0;
          const nl = buf.getLine(line);
          while (col < nl.length - 1 && (nl[col] === ' ' || nl[col] === '\t')) col++;
        } else {
          col = Math.max(0, text.length - 1);
          continue;
        }
      }
      const t2 = buf.getLine(line);
      // skip whitespace
      while (col < t2.length - 1 && (t2[col] === ' ' || t2[col] === '\t')) col++;
      const cls = charClass(t2[col]);
      while (col < t2.length - 1 && charClass(t2[col + 1]) === cls) col++;
    }
    return { cursor: { line, col }, inclusive: true };
  },
  '0'(buf, cur) {
    return { cursor: { line: cur.line, col: 0 } };
  },
  '^'(buf, cur) {
    const text = buf.getLine(cur.line);
    let col = 0;
    while (col < text.length && (text[col] === ' ' || text[col] === '\t')) col++;
    return { cursor: { line: cur.line, col } };
  },
  '$'(buf, cur) {
    const len = buf.getLine(cur.line).length;
    return { cursor: { line: cur.line, col: Math.max(0, len - 1) }, inclusive: true };
  },
  gg(buf, cur, count) {
    const line = count > 1 ? Math.min(count - 1, buf.lineCount() - 1) : 0;
    return { cursor: { line, col: 0 }, linewise: true };
  },
  G(buf, cur, count) {
    const line = count > 1 ? Math.min(count - 1, buf.lineCount() - 1) : buf.lineCount() - 1;
    return { cursor: { line, col: 0 }, linewise: true };
  },
};

// f/t/F/T motions created dynamically
export function findCharMotion(dir: 'f' | 'F' | 't' | 'T', ch: string): MotionFn {
  return (buf, cur, count) => {
    const text = buf.getLine(cur.line);
    let col = cur.col;
    const forward = dir === 'f' || dir === 't';
    for (let i = 0; i < count; i++) {
      if (forward) {
        const idx = text.indexOf(ch, col + 1);
        if (idx === -1) return { cursor: cur };
        col = idx;
      } else {
        const idx = text.lastIndexOf(ch, col - 1);
        if (idx === -1) return { cursor: cur };
        col = idx;
      }
    }
    if (dir === 't') col--;
    if (dir === 'T') col++;
    return { cursor: { line: cur.line, col }, inclusive: forward };
  };
}

export function searchMotion(buffer: Buffer, cursor: Cursor, pattern: string, forward: boolean): MotionResult {
  try {
    const re = new RegExp(pattern);
    const lines = buffer.lineCount();
    for (let i = 1; i <= lines; i++) {
      const lineIdx = forward
        ? (cursor.line + i) % lines
        : (cursor.line - i + lines) % lines;
      const text = buffer.getLine(lineIdx);
      const match = re.exec(text);
      if (match) {
        return { cursor: { line: lineIdx, col: match.index } };
      }
    }
    // also check current line after cursor
    const curLine = buffer.getLine(cursor.line);
    const after = curLine.slice(cursor.col + 1);
    const m = re.exec(after);
    if (m) {
      return { cursor: { line: cursor.line, col: cursor.col + 1 + m.index } };
    }
  } catch { /* invalid regex */ }
  return { cursor: cursor };
}
