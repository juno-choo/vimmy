import type { Cursor } from './types';
import { Buffer } from './buffer';

export interface TextObjectRange {
  start: Cursor;
  end: Cursor;
  linewise?: boolean;
}

function findWordBoundary(text: string, col: number, inner: boolean): [number, number] {
  if (text.length === 0) return [0, 0];
  const isWord = (c: string) => /\w/.test(c);
  const cls = isWord(text[col]) ? isWord : (c: string) => !isWord(c) && c !== ' ' && c !== '\t';

  let start = col;
  let end = col;

  if (text[col] === ' ' || text[col] === '\t') {
    while (start > 0 && (text[start - 1] === ' ' || text[start - 1] === '\t')) start--;
    while (end < text.length - 1 && (text[end + 1] === ' ' || text[end + 1] === '\t')) end++;
    return [start, end];
  }

  while (start > 0 && cls(text[start - 1])) start--;
  while (end < text.length - 1 && cls(text[end + 1])) end++;

  if (!inner) {
    // include trailing whitespace
    let trailing = end + 1;
    while (trailing < text.length && (text[trailing] === ' ' || text[trailing] === '\t')) trailing++;
    if (trailing > end + 1) {
      end = trailing - 1;
    } else {
      // or leading whitespace
      let leading = start - 1;
      while (leading >= 0 && (text[leading] === ' ' || text[leading] === '\t')) leading--;
      if (leading < start - 1) start = leading + 1;
    }
  }
  return [start, end];
}

function findEnclosing(text: string, col: number, open: string, close: string, inner: boolean, buffer?: Buffer, line?: number): TextObjectRange | null {
  // Search for enclosing pair in single line first
  let depth = 0;
  let start = -1;
  for (let i = col; i >= 0; i--) {
    if (text[i] === close && i !== col) depth++;
    if (text[i] === open) {
      if (depth === 0) { start = i; break; }
      depth--;
    }
  }
  if (start === -1) return null;

  depth = 0;
  let end = -1;
  for (let i = col; i < text.length; i++) {
    if (text[i] === open && i !== start) depth++;
    if (text[i] === close) {
      if (depth === 0) { end = i; break; }
      depth--;
    }
  }
  if (end === -1) return null;

  const ln = line ?? 0;
  if (inner) {
    return { start: { line: ln, col: start + 1 }, end: { line: ln, col: end - 1 } };
  }
  return { start: { line: ln, col: start }, end: { line: ln, col: end } };
}

function findQuoted(text: string, col: number, quote: string, inner: boolean, line: number): TextObjectRange | null {
  const positions: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === quote && (i === 0 || text[i - 1] !== '\\')) positions.push(i);
  }
  // Find pair surrounding cursor
  for (let i = 0; i < positions.length - 1; i += 2) {
    if (positions[i] <= col && col <= positions[i + 1]) {
      if (inner) {
        return { start: { line, col: positions[i] + 1 }, end: { line, col: positions[i + 1] - 1 } };
      }
      return { start: { line, col: positions[i] }, end: { line, col: positions[i + 1] } };
    }
  }
  return null;
}

export function resolveTextObject(buffer: Buffer, cursor: Cursor, obj: string): TextObjectRange | null {
  const inner = obj[0] === 'i';
  const type = obj[1];
  const text = buffer.getLine(cursor.line);

  switch (type) {
    case 'w':
      const [ws, we] = findWordBoundary(text, cursor.col, inner);
      return { start: { line: cursor.line, col: ws }, end: { line: cursor.line, col: we } };
    case '"':
    case "'":
    case '`':
      return findQuoted(text, cursor.col, type, inner, cursor.line);
    case '(':
    case ')':
    case 'b':
      return findEnclosing(text, cursor.col, '(', ')', inner, buffer, cursor.line);
    case '[':
    case ']':
      return findEnclosing(text, cursor.col, '[', ']', inner, buffer, cursor.line);
    case '{':
    case '}':
    case 'B':
      return findEnclosing(text, cursor.col, '{', '}', inner, buffer, cursor.line);
    case '<':
    case '>':
      return findEnclosing(text, cursor.col, '<', '>', inner, buffer, cursor.line);
    default:
      return null;
  }
}
