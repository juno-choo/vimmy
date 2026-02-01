export class Buffer {
  lines: string[];

  constructor(lines: string[]) {
    this.lines = lines.length === 0 ? [''] : [...lines];
  }

  getLine(n: number): string {
    return this.lines[n] ?? '';
  }

  lineCount(): number {
    return this.lines.length;
  }

  setLine(n: number, text: string): void {
    if (n >= 0 && n < this.lines.length) {
      this.lines[n] = text;
    }
  }

  insertLine(n: number, text: string): void {
    this.lines.splice(n, 0, text);
  }

  deleteLine(n: number): string {
    if (this.lines.length <= 1) {
      const removed = this.lines[0];
      this.lines[0] = '';
      return removed;
    }
    return this.lines.splice(n, 1)[0] ?? '';
  }

  deleteLines(start: number, count: number): string[] {
    if (count <= 0) return [];
    const actualCount = Math.min(count, this.lines.length - start);
    const removed = this.lines.splice(start, actualCount);
    if (this.lines.length === 0) this.lines = [''];
    return removed;
  }

  deleteRange(startLine: number, startCol: number, endLine: number, endCol: number): string[] {
    if (startLine === endLine) {
      const line = this.lines[startLine];
      const deleted = line.slice(startCol, endCol + 1);
      this.lines[startLine] = line.slice(0, startCol) + line.slice(endCol + 1);
      return [deleted];
    }
    const result: string[] = [];
    const firstLine = this.lines[startLine];
    result.push(firstLine.slice(startCol));
    for (let i = startLine + 1; i < endLine; i++) {
      result.push(this.lines[i]);
    }
    const lastLine = this.lines[endLine];
    result.push(lastLine.slice(0, endCol + 1));
    const newLine = firstLine.slice(0, startCol) + lastLine.slice(endCol + 1);
    this.lines.splice(startLine, endLine - startLine + 1, newLine);
    return result;
  }

  insertAt(line: number, col: number, text: string): void {
    const l = this.lines[line] ?? '';
    this.lines[line] = l.slice(0, col) + text + l.slice(col);
  }

  joinLines(lineNum: number): void {
    if (lineNum >= this.lines.length - 1) return;
    const current = this.lines[lineNum];
    const next = this.lines[lineNum + 1];
    const separator = current.length > 0 && next.length > 0 ? ' ' : '';
    this.lines[lineNum] = current + separator + next;
    this.lines.splice(lineNum + 1, 1);
  }

  clone(): Buffer {
    return new Buffer([...this.lines]);
  }

  toArray(): string[] {
    return [...this.lines];
  }
}
