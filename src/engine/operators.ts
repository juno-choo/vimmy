import type { Cursor, Register } from './types';
import { Buffer } from './buffer';
import type { MotionResult } from './motions';
import type { TextObjectRange } from './textObjects';
import { orderCursors, cursorBefore } from './cursor';

export interface OperatorResult {
  buffer: Buffer;
  cursor: Cursor;
  deleted?: Register;
  enterInsert?: boolean;
}

function deleteRange(
  buffer: Buffer,
  start: Cursor,
  end: Cursor, // inclusive end
  linewise: boolean
): { cursor: Cursor; deleted: Register } {
  if (linewise) {
    const s = Math.min(start.line, end.line);
    const e = Math.max(start.line, end.line);
    const removed = buffer.deleteLines(s, e - s + 1);
    const line = Math.min(s, buffer.lineCount() - 1);
    return { cursor: { line, col: 0 }, deleted: { content: removed, linewise: true } };
  }
  const [s, e] = orderCursors(start, end);
  const removed = buffer.deleteRange(s.line, s.col, e.line, e.col);
  const col = Math.min(s.col, Math.max(0, buffer.getLine(s.line).length - 1));
  return { cursor: { line: s.line, col }, deleted: { content: removed, linewise: false } };
}

function getMotionEnd(cursor: Cursor, motion: MotionResult): { start: Cursor; end: Cursor; linewise: boolean } {
  const [s, e] = orderCursors(cursor, motion.cursor);
  const linewise = motion.linewise ?? false;
  if (linewise) return { start: s, end: e, linewise: true };

  // For exclusive motions (like w), the end is one before the motion target
  if (!motion.inclusive && cursorBefore(cursor, motion.cursor)) {
    // Forward exclusive: delete up to but not including target
    const endCol = motion.cursor.col - 1;
    if (motion.cursor.line === cursor.line && endCol < cursor.col) {
      // Motion didn't move meaningfully
      return { start: cursor, end: cursor, linewise: false };
    }
    const end = endCol >= 0
      ? { line: motion.cursor.line, col: endCol }
      : { line: motion.cursor.line - 1, col: 0 }; // wrap not needed for simple cases
    return { start: cursor, end, linewise: false };
  }

  return { start: s, end: e, linewise: false };
}

export function deleteOperator(
  buffer: Buffer,
  cursor: Cursor,
  motion: MotionResult | null,
  textObj: TextObjectRange | null,
  linewise: boolean
): OperatorResult {
  if (textObj) {
    const { cursor: newCur, deleted } = deleteRange(buffer, textObj.start, textObj.end, textObj.linewise ?? false);
    return { buffer, cursor: newCur, deleted };
  }
  if (motion) {
    const lw = linewise || (motion.linewise ?? false);
    if (lw) {
      const { cursor: newCur, deleted } = deleteRange(buffer, cursor, motion.cursor, true);
      return { buffer, cursor: newCur, deleted };
    }
    const range = getMotionEnd(cursor, motion);
    const { cursor: newCur, deleted } = deleteRange(buffer, range.start, range.end, range.linewise);
    return { buffer, cursor: newCur, deleted };
  }
  return { buffer, cursor };
}

export function changeOperator(
  buffer: Buffer,
  cursor: Cursor,
  motion: MotionResult | null,
  textObj: TextObjectRange | null,
  linewise: boolean
): OperatorResult {
  const result = deleteOperator(buffer, cursor, motion, textObj, linewise);
  return { ...result, enterInsert: true };
}

export function yankOperator(
  buffer: Buffer,
  cursor: Cursor,
  motion: MotionResult | null,
  textObj: TextObjectRange | null,
  linewise: boolean
): OperatorResult {
  // Yank without deleting
  if (textObj) {
    const [s, e] = orderCursors(textObj.start, textObj.end);
    if (textObj.linewise) {
      const content = [];
      for (let i = s.line; i <= e.line; i++) content.push(buffer.getLine(i));
      return { buffer, cursor, deleted: { content, linewise: true } };
    }
    if (s.line === e.line) {
      const text = buffer.getLine(s.line).slice(s.col, e.col + 1);
      return { buffer, cursor, deleted: { content: [text], linewise: false } };
    }
    const content: string[] = [buffer.getLine(s.line).slice(s.col)];
    for (let i = s.line + 1; i < e.line; i++) content.push(buffer.getLine(i));
    content.push(buffer.getLine(e.line).slice(0, e.col + 1));
    return { buffer, cursor, deleted: { content, linewise: false } };
  }
  if (motion) {
    const lw = linewise || (motion.linewise ?? false);
    const [s, e] = orderCursors(cursor, motion.cursor);
    if (lw) {
      const content = [];
      for (let i = s.line; i <= e.line; i++) content.push(buffer.getLine(i));
      return { buffer, cursor, deleted: { content, linewise: true } };
    }
    if (s.line === e.line) {
      const endCol = motion.inclusive ? e.col + 1 : e.col;
      const text = buffer.getLine(s.line).slice(s.col, endCol);
      return { buffer, cursor, deleted: { content: [text], linewise: false } };
    }
    const content: string[] = [buffer.getLine(s.line).slice(s.col)];
    for (let i = s.line + 1; i < e.line; i++) content.push(buffer.getLine(i));
    const endCol = motion.inclusive ? e.col + 1 : e.col;
    content.push(buffer.getLine(e.line).slice(0, endCol));
    return { buffer, cursor, deleted: { content, linewise: false } };
  }
  return { buffer, cursor };
}
