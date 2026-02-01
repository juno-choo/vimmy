import type { Mark } from './types';

export class MarkManager {
  private marks: Record<string, Mark> = {};

  set(name: string, mark: Mark): void {
    this.marks[name] = { ...mark };
  }

  get(name: string): Mark | undefined {
    return this.marks[name];
  }

  snapshot(): Record<string, Mark> {
    const result: Record<string, Mark> = {};
    for (const [k, v] of Object.entries(this.marks)) {
      result[k] = { ...v };
    }
    return result;
  }
}
