import type { Cursor, Register } from './types';
import { Buffer } from './buffer';

export function deleteChar(buffer: Buffer, cursor: Cursor, count: number): { cursor: Cursor; deleted: Register } {
  const line = buffer.getLine(cursor.line);
  const end = Math.min(cursor.col + count, line.length);
  const deleted = line.slice(cursor.col, end);
  buffer.setLine(cursor.line, line.slice(0, cursor.col) + line.slice(end));
  const newCol = Math.min(cursor.col, Math.max(0, buffer.getLine(cursor.line).length - 1));
  return { cursor: { line: cursor.line, col: newCol }, deleted: { content: [deleted], linewise: false } };
}

export function replaceChar(buffer: Buffer, cursor: Cursor, ch: string): Cursor {
  const line = buffer.getLine(cursor.line);
  if (cursor.col < line.length) {
    buffer.setLine(cursor.line, line.slice(0, cursor.col) + ch + line.slice(cursor.col + 1));
  }
  return cursor;
}

export function deleteLine(buffer: Buffer, cursor: Cursor, count: number): { cursor: Cursor; deleted: Register } {
  const start = cursor.line;
  const end = Math.min(start + count, buffer.lineCount());
  const removed = buffer.deleteLines(start, end - start);
  const line = Math.min(start, buffer.lineCount() - 1);
  return { cursor: { line, col: 0 }, deleted: { content: removed, linewise: true } };
}

export function yankLine(buffer: Buffer, cursor: Cursor, count: number): Register {
  const content: string[] = [];
  for (let i = cursor.line; i < Math.min(cursor.line + count, buffer.lineCount()); i++) {
    content.push(buffer.getLine(i));
  }
  return { content, linewise: true };
}

export function putAfter(buffer: Buffer, cursor: Cursor, reg: Register): Cursor {
  if (reg.linewise) {
    for (let i = reg.content.length - 1; i >= 0; i--) {
      buffer.insertLine(cursor.line + 1, reg.content[i]);
    }
    return { line: cursor.line + 1, col: 0 };
  }
  const text = reg.content.join('\n');
  const line = buffer.getLine(cursor.line);
  const col = Math.min(cursor.col + 1, line.length);
  buffer.setLine(cursor.line, line.slice(0, col) + text + line.slice(col));
  return { line: cursor.line, col: col + text.length - 1 };
}

export function putBefore(buffer: Buffer, cursor: Cursor, reg: Register): Cursor {
  if (reg.linewise) {
    for (let i = reg.content.length - 1; i >= 0; i--) {
      buffer.insertLine(cursor.line, reg.content[i]);
    }
    return { line: cursor.line, col: 0 };
  }
  const text = reg.content.join('\n');
  buffer.insertAt(cursor.line, cursor.col, text);
  return { line: cursor.line, col: cursor.col + text.length - 1 };
}

export function joinLine(buffer: Buffer, cursor: Cursor, count: number): Cursor {
  const times = Math.min(count, buffer.lineCount() - cursor.line - 1);
  for (let i = 0; i < times; i++) {
    const col = buffer.getLine(cursor.line).length;
    buffer.joinLines(cursor.line);
    return { line: cursor.line, col };
  }
  return cursor;
}
