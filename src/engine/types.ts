export interface Cursor {
  line: number;
  col: number;
}

export type Mode = 'normal' | 'insert' | 'visual' | 'visual-line' | 'command';

export interface Register {
  content: string[];
  linewise: boolean;
}

export interface Mark {
  line: number;
  col: number;
}

export interface MacroRecording {
  register: string;
  keys: string[];
}

export interface PendingCommand {
  count: number;
  register: string;
  operator: string;
  pendingKeys: string;
}

export interface VimStateSnapshot {
  buffer: string[];
  cursor: Cursor;
  mode: Mode;
  registers: Record<string, Register>;
  marks: Record<string, Mark>;
  pending: PendingCommand;
  statusMessage: string;
  visualStart: Cursor | null;
  recording: MacroRecording | null;
  commandBuffer: string;
}
