import type { Cursor, Mode, Register } from './types';
import { Buffer } from './buffer';
import { motions, findCharMotion, type MotionResult } from './motions';
import { resolveTextObject } from './textObjects';
import { deleteOperator, changeOperator, yankOperator } from './operators';
import { deleteChar, replaceChar, deleteLine, yankLine, putAfter, putBefore, joinLine } from './commands';
import { enterInsertMode, processInsertKey, applyInsertAction } from './insertMode';
import { getVisualRange } from './visualMode';
import { RegisterManager } from './registers';
import { MarkManager } from './marks';
import { MacroManager } from './macros';
import type { ParsedCommand } from './keyParser';
import { clampCursor, orderCursors } from './cursor';

export interface DispatchState {
  buffer: Buffer;
  cursor: Cursor;
  mode: Mode;
  registers: RegisterManager;
  marks: MarkManager;
  macros: MacroManager;
  visualStart: Cursor | null;
  statusMessage: string;
  commandBuffer: string;
}

export function dispatchNormalCommand(state: DispatchState, cmd: ParsedCommand): void {
  const { buffer, cursor } = state;
  const count = cmd.count || 1;

  // Motion only (no operator)
  if (!cmd.operator && cmd.motion) {
    const motionFn = cmd.motion === 'f' || cmd.motion === 't' || cmd.motion === 'F' || cmd.motion === 'T'
      ? findCharMotion(cmd.motion as 'f' | 't' | 'F' | 'T', cmd.motionArg)
      : motions[cmd.motion];
    if (motionFn) {
      const result = motionFn(buffer, cursor, count);
      state.cursor = clampCursor(result.cursor, buffer, 'normal');
    }
    return;
  }

  // Operator + motion/textobj
  if (cmd.operator === 'd' || cmd.operator === 'c' || cmd.operator === 'y') {
    let motion: MotionResult | null = null;
    let textObj = cmd.textObject ? resolveTextObject(buffer, cursor, cmd.textObject) : null;
    let linewise = false;

    if (cmd.motion === '_') {
      // dd/cc/yy
      linewise = true;
      motion = { cursor: { line: Math.min(cursor.line + count - 1, buffer.lineCount() - 1), col: 0 }, linewise: true };
    } else if (cmd.motion) {
      // cw behaves like ce in Vim (special case)
      let motionKey = cmd.motion;
      if (cmd.operator === 'c' && motionKey === 'w') motionKey = 'e';

      const motionFn = motionKey === 'f' || motionKey === 't' || motionKey === 'F' || motionKey === 'T'
        ? findCharMotion(motionKey as 'f' | 't' | 'F' | 'T', cmd.motionArg)
        : motions[motionKey];
      if (motionFn) {
        motion = motionFn(buffer, cursor, count);
        linewise = motion.linewise ?? false;
      }
    }

    const opFn = cmd.operator === 'd' ? deleteOperator : cmd.operator === 'c' ? changeOperator : yankOperator;
    const result = opFn(buffer, cursor, motion, textObj, linewise);
    state.cursor = clampCursor(result.cursor, buffer, result.enterInsert ? 'insert' : 'normal');
    if (result.deleted) {
      state.registers.set(cmd.register, result.deleted);
    }
    if (result.enterInsert) {
      state.mode = 'insert';
    }
    return;
  }

  // Simple commands
  switch (cmd.operator) {
    case 'x': {
      const res = deleteChar(buffer, cursor, count);
      state.cursor = clampCursor(res.cursor, buffer, 'normal');
      state.registers.set('"', res.deleted);
      break;
    }
    case 'r': {
      state.cursor = replaceChar(buffer, cursor, cmd.motionArg);
      break;
    }
    case 'p': {
      const reg = state.registers.get(cmd.register);
      state.cursor = clampCursor(putAfter(buffer, cursor, reg), buffer, 'normal');
      break;
    }
    case 'P': {
      const reg = state.registers.get(cmd.register);
      state.cursor = clampCursor(putBefore(buffer, cursor, reg), buffer, 'normal');
      break;
    }
    case 'J': {
      state.cursor = joinLine(buffer, cursor, count);
      break;
    }
    case 'u': {
      // Undo handled at VimState level
      break;
    }
    case 'i': case 'a': case 'I': case 'A': case 'o': case 'O': {
      state.cursor = enterInsertMode(buffer, cursor, cmd.operator);
      state.mode = 'insert';
      break;
    }
    case 'v': {
      state.mode = 'visual';
      state.visualStart = { ...cursor };
      break;
    }
    case 'V': {
      state.mode = 'visual-line';
      state.visualStart = { ...cursor };
      break;
    }
    case 'm': {
      state.marks.set(cmd.motionArg, { ...cursor });
      break;
    }
    case "'": {
      const mark = state.marks.get(cmd.motionArg);
      if (mark) {
        state.cursor = clampCursor({ line: mark.line, col: mark.col }, buffer, 'normal');
      }
      break;
    }
    case 'q': {
      if (state.macros.isRecording()) {
        state.macros.stopRecording();
        state.statusMessage = '';
      } else {
        state.macros.startRecording(cmd.motionArg);
        state.statusMessage = `recording @${cmd.motionArg}`;
      }
      break;
    }
    case '@': {
      // Macro playback handled at VimState level
      break;
    }
    case '/': {
      state.mode = 'command';
      state.commandBuffer = '/';
      break;
    }
  }
}

export function dispatchVisualCommand(state: DispatchState, cmd: ParsedCommand): void {
  const { buffer, cursor } = state;
  const count = cmd.count || 1;
  const visualMode = state.mode as 'visual' | 'visual-line';

  // Escape exits visual
  // Motions move cursor in visual
  if (cmd.motion && !cmd.operator) {
    const motionFn = cmd.motion === 'f' || cmd.motion === 't' || cmd.motion === 'F' || cmd.motion === 'T'
      ? findCharMotion(cmd.motion as 'f' | 't' | 'F' | 'T', cmd.motionArg)
      : motions[cmd.motion];
    if (motionFn) {
      const result = motionFn(buffer, cursor, count);
      state.cursor = clampCursor(result.cursor, buffer, 'normal');
    }
    return;
  }

  // Operators in visual mode
  if (cmd.operator === 'd' || cmd.operator === 'c' || cmd.operator === 'y' || cmd.operator === 'x') {
    if (!state.visualStart) return;
    const range = getVisualRange(state.visualStart, cursor, visualMode, buffer);
    const op = cmd.operator === 'y' ? 'y' : 'd';

    if (range.linewise) {
      const removed = buffer.deleteLines(range.startLine, range.endLine - range.startLine + 1);
      state.registers.set('"', { content: removed, linewise: true });
      state.cursor = clampCursor({ line: range.startLine, col: 0 }, buffer, 'normal');
    } else {
      if (op === 'y') {
        const [s, e] = orderCursors(state.visualStart, cursor);
        if (s.line === e.line) {
          const text = buffer.getLine(s.line).slice(s.col, e.col + 1);
          state.registers.set('"', { content: [text], linewise: false });
        }
        state.cursor = clampCursor(s, buffer, 'normal');
      } else {
        const removed = buffer.deleteRange(range.startLine, range.startCol, range.endLine, range.endCol);
        state.registers.set('"', { content: removed, linewise: false });
        state.cursor = clampCursor({ line: range.startLine, col: range.startCol }, buffer, 'normal');
      }
    }

    state.mode = cmd.operator === 'c' ? 'insert' : 'normal';
    state.visualStart = null;
    return;
  }
}
