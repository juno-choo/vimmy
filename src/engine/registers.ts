import type { Register } from './types';

export class RegisterManager {
  private regs: Record<string, Register> = {};

  get(name: string): Register {
    return this.regs[name] ?? { content: [''], linewise: false };
  }

  set(name: string, reg: Register): void {
    this.regs[name] = reg;
    // Also update unnamed register
    if (name !== '"') {
      this.regs['"'] = reg;
    }
  }

  snapshot(): Record<string, Register> {
    const result: Record<string, Register> = {};
    for (const [k, v] of Object.entries(this.regs)) {
      result[k] = { content: [...v.content], linewise: v.linewise };
    }
    return result;
  }
}
