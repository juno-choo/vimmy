import type { MacroRecording } from './types';

export class MacroManager {
  private macros: Record<string, string[]> = {};
  recording: MacroRecording | null = null;

  startRecording(register: string): void {
    this.recording = { register, keys: [] };
  }

  recordKey(key: string): void {
    if (this.recording) {
      this.recording.keys.push(key);
    }
  }

  stopRecording(): void {
    if (this.recording) {
      this.macros[this.recording.register] = this.recording.keys;
      this.recording = null;
    }
  }

  get(register: string): string[] | undefined {
    return this.macros[register];
  }

  isRecording(): boolean {
    return this.recording !== null;
  }

  snapshot(): MacroRecording | null {
    if (!this.recording) return null;
    return { register: this.recording.register, keys: [...this.recording.keys] };
  }
}
