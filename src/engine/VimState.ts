import type { Cursor, Mode, VimStateSnapshot, PendingCommand } from './types';
import { Buffer } from './buffer';
import { clampCursor } from './cursor';
import { RegisterManager } from './registers';
import { MarkManager } from './marks';
import { MacroManager } from './macros';
import { createPending, parseKeySequence, type ParsedCommand } from './keyParser';
import { dispatchNormalCommand, dispatchVisualCommand, type DispatchState } from './dispatcher';
import { processInsertKey, applyInsertAction } from './insertMode';
import { searchMotion } from './motions';

const MAX_UNDO = 100;

export class VimState {
  buffer: Buffer;
  cursor: Cursor;
  mode: Mode;
  registers: RegisterManager;
  marks: MarkManager;
  macros: MacroManager;
  visualStart: Cursor | null = null;
  statusMessage = '';
  commandBuffer = '';
  private pending: PendingCommand;
  private undoStack: VimStateSnapshot[] = [];
  private playingMacro = false;

  constructor(lines: string[], cursor?: Cursor) {
    this.buffer = new Buffer(lines);
    this.cursor = cursor ? clampCursor(cursor, this.buffer, 'normal') : { line: 0, col: 0 };
    this.mode = 'normal';
    this.registers = new RegisterManager();
    this.marks = new MarkManager();
    this.macros = new MacroManager();
    this.pending = createPending();
  }

  private pushUndo(): void {
    this.undoStack.push(this.snapshot());
    if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
  }

  private undo(): void {
    const prev = this.undoStack.pop();
    if (prev) {
      this.buffer = new Buffer(prev.buffer);
      this.cursor = prev.cursor;
      this.mode = prev.mode;
    }
  }

  processKey(key: string): VimStateSnapshot {
    if (this.macros.isRecording() && !(key === 'q' && this.mode === 'normal')) {
      this.macros.recordKey(key);
    }

    if (this.mode === 'insert') {
      return this.processInsertModeKey(key);
    }

    if (this.mode === 'command') {
      return this.processCommandModeKey(key);
    }

    // Handle q to stop recording before parser
    if (key === 'q' && this.mode === 'normal' && this.macros.isRecording() && this.pending.pendingKeys === '') {
      this.macros.stopRecording();
      this.statusMessage = '';
      this.pending = createPending();
      return this.snapshot();
    }

    if (key === 'Escape') {
      this.mode = 'normal';
      this.visualStart = null;
      this.pending = createPending();
      this.statusMessage = '';
      this.cursor = clampCursor(this.cursor, this.buffer, 'normal');
      return this.snapshot();
    }

    const inVisual = this.mode === 'visual' || this.mode === 'visual-line';
    const parsed = parseKeySequence(this.pending, key, inVisual);

    if (!parsed) {
      this.pending = createPending();
      return this.snapshot();
    }

    if (!parsed.complete) {
      this.pending = { count: parsed.count, register: parsed.register, operator: parsed.operator, pendingKeys: key };
      return this.snapshot();
    }

    // Complete command - reset pending
    this.pending = createPending();

    // Handle undo specially
    if (parsed.operator === 'u' && this.mode === 'normal') {
      this.undo();
      return this.snapshot();
    }

    // Handle macro playback
    if (parsed.operator === '@' && this.mode === 'normal') {
      const macroKeys = this.macros.get(parsed.motionArg);
      if (macroKeys && !this.playingMacro) {
        this.playingMacro = true;
        for (let c = 0; c < parsed.count; c++) {
          for (const mk of macroKeys) {
            this.processKey(mk);
          }
        }
        this.playingMacro = false;
      }
      return this.snapshot();
    }

    // Push undo before mutating (for normal mode commands that change buffer)
    const willMutate = this.willMutateBuffer(parsed);
    if (willMutate) {
      this.pushUndo();
    }

    const dispatchState: DispatchState = {
      buffer: this.buffer,
      cursor: this.cursor,
      mode: this.mode,
      registers: this.registers,
      marks: this.marks,
      macros: this.macros,
      visualStart: this.visualStart,
      statusMessage: this.statusMessage,
      commandBuffer: this.commandBuffer,
    };

    if (inVisual) {
      dispatchVisualCommand(dispatchState, parsed);
    } else {
      dispatchNormalCommand(dispatchState, parsed);
    }

    this.cursor = dispatchState.cursor;
    this.mode = dispatchState.mode;
    this.visualStart = dispatchState.visualStart;
    this.statusMessage = dispatchState.statusMessage;
    this.commandBuffer = dispatchState.commandBuffer;

    return this.snapshot();
  }

  private processInsertModeKey(key: string): VimStateSnapshot {
    const action = processInsertKey(key);
    if (action === 'exit') {
      this.mode = 'normal';
      this.cursor = clampCursor(
        { line: this.cursor.line, col: Math.max(0, this.cursor.col - 1) },
        this.buffer,
        'normal'
      );
      return this.snapshot();
    }
    if (action) {
      this.cursor = applyInsertAction(this.buffer, this.cursor, action);
    }
    return this.snapshot();
  }

  private processCommandModeKey(key: string): VimStateSnapshot {
    if (key === 'Escape') {
      this.mode = 'normal';
      this.commandBuffer = '';
      return this.snapshot();
    }
    if (key === 'Enter') {
      // Execute search
      if (this.commandBuffer.startsWith('/')) {
        const pattern = this.commandBuffer.slice(1);
        if (pattern) {
          this.pushUndo();
          const result = searchMotion(this.buffer, this.cursor, pattern, true);
          this.cursor = clampCursor(result.cursor, this.buffer, 'normal');
          this.statusMessage = `/${pattern}`;
        }
      }
      this.mode = 'normal';
      this.commandBuffer = '';
      return this.snapshot();
    }
    if (key === 'Backspace') {
      this.commandBuffer = this.commandBuffer.slice(0, -1);
      if (this.commandBuffer.length === 0) {
        this.mode = 'normal';
      }
      return this.snapshot();
    }
    if (key.length === 1) {
      this.commandBuffer += key;
    }
    return this.snapshot();
  }

  private willMutateBuffer(cmd: ParsedCommand): boolean {
    if (cmd.operator === 'd' || cmd.operator === 'c' || cmd.operator === 'x' || cmd.operator === 'r'
      || cmd.operator === 'p' || cmd.operator === 'P' || cmd.operator === 'J'
      || cmd.operator === 'o' || cmd.operator === 'O'
      || cmd.operator === 'i' || cmd.operator === 'a' || cmd.operator === 'I' || cmd.operator === 'A') {
      return true;
    }
    return false;
  }

  snapshot(): VimStateSnapshot {
    return {
      buffer: this.buffer.toArray(),
      cursor: { ...this.cursor },
      mode: this.mode,
      registers: this.registers.snapshot(),
      marks: this.marks.snapshot(),
      pending: { ...this.pending },
      statusMessage: this.statusMessage,
      visualStart: this.visualStart ? { ...this.visualStart } : null,
      recording: this.macros.snapshot(),
      commandBuffer: this.commandBuffer,
    };
  }

  reset(lines: string[], cursor?: Cursor): void {
    this.buffer = new Buffer(lines);
    this.cursor = cursor ? clampCursor(cursor, this.buffer, 'normal') : { line: 0, col: 0 };
    this.mode = 'normal';
    this.visualStart = null;
    this.statusMessage = '';
    this.commandBuffer = '';
    this.pending = createPending();
    this.undoStack = [];
  }
}
