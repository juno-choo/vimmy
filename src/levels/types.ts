export interface Level {
  id: string;
  group: string;
  title: string;
  objective: string;
  initialBuffer: string[];
  initialCursor: { line: number; col: number };
  goalBuffer: string[];
  goalCursor?: { line: number; col: number };
  allowedCommands: string[];
  newCommands: string[];
  hints: string[];
  starThresholds: [number, number, number]; // 3★, 2★, 1★
}
