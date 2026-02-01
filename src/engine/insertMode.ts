import type { Cursor } from './types';
import { Buffer } from './buffer';

export interface InsertAction {
  type: 'char' | 'backspace' | 'delete' | 'enter' | 'tab';
  char?: string;
}

export function processInsertKey(key: string): InsertAction | 'exit' | null {
  if (key === 'Escape') return 'exit';
  if (key === 'Backspace') return { type: 'backspace' };
  if (key === 'Delete') return { type: 'delete' };
  if (key === 'Enter') return { type: 'enter' };
  if (key === 'Tab') return { type: 'tab' };
  if (key.length === 1) return { type: 'char', char: key };
  return null;
}

export function applyInsertAction(
  buffer: Buffer,
  cursor: Cursor,
  action: InsertAction
): Cursor {
  switch (action.type) {
    case 'char': {
      buffer.insertAt(cursor.line, cursor.col, action.char!);
      return { line: cursor.line, col: cursor.col + 1 };
    }
    case 'backspace': {
      if (cursor.col > 0) {
        const line = buffer.getLine(cursor.line);
        buffer.setLine(cursor.line, line.slice(0, cursor.col - 1) + line.slice(cursor.col));
        return { line: cursor.line, col: cursor.col - 1 };
      } else if (cursor.line > 0) {
        const prevLen = buffer.getLine(cursor.line - 1).length;
        buffer.joinLines(cursor.line - 1);
        return { line: cursor.line - 1, col: prevLen };
      }
      return cursor;
    }
    case 'delete': {
      const line = buffer.getLine(cursor.line);
      if (cursor.col < line.length) {
        buffer.setLine(cursor.line, line.slice(0, cursor.col) + line.slice(cursor.col + 1));
      } else if (cursor.line < buffer.lineCount() - 1) {
        buffer.joinLines(cursor.line);
      }
      return cursor;
    }
    case 'enter': {
      const line = buffer.getLine(cursor.line);
      const before = line.slice(0, cursor.col);
      const after = line.slice(cursor.col);
      buffer.setLine(cursor.line, before);
      buffer.insertLine(cursor.line + 1, after);
      return { line: cursor.line + 1, col: 0 };
    }
    case 'tab': {
      buffer.insertAt(cursor.line, cursor.col, '  ');
      return { line: cursor.line, col: cursor.col + 2 };
    }
  }
}

export function enterInsertMode(
  buffer: Buffer,
  cursor: Cursor,
  variant: string
): Cursor {
  switch (variant) {
    case 'i': return cursor;
    case 'a': return { line: cursor.line, col: Math.min(cursor.col + 1, buffer.getLine(cursor.line).length) };
    case 'I': {
      const text = buffer.getLine(cursor.line);
      let col = 0;
      while (col < text.length && (text[col] === ' ' || text[col] === '\t')) col++;
      return { line: cursor.line, col };
    }
    case 'A': return { line: cursor.line, col: buffer.getLine(cursor.line).length };
    case 'o': {
      buffer.insertLine(cursor.line + 1, '');
      return { line: cursor.line + 1, col: 0 };
    }
    case 'O': {
      buffer.insertLine(cursor.line, '');
      return { line: cursor.line, col: 0 };
    }
    default: return cursor;
  }
}
