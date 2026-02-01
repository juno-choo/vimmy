import type { PendingCommand } from './types';

export interface ParsedCommand {
  count: number;
  register: string;
  operator: string;
  motion: string;
  motionArg: string;
  textObject: string;
  complete: boolean;
}

const OPERATORS = new Set(['d', 'c', 'y']);
const MOTIONS = new Set(['h', 'j', 'k', 'l', 'w', 'b', 'e', '0', '$', '^', 'G']);
const CHAR_MOTIONS = new Set(['f', 't', 'F', 'T']);
const TEXT_OBJ_TYPES = new Set(['w', '"', "'", '`', '(', ')', '[', ']', '{', '}', 'b', 'B', '<', '>']);
const SIMPLE_COMMANDS = new Set(['x', 'p', 'P', 'J', 'u', 'o', 'O', 'A', 'I']);
const INSERT_COMMANDS = new Set(['i', 'a']);

export function createPending(): PendingCommand {
  return { count: 0, register: '"', operator: '', pendingKeys: '' };
}

// State machine: pendingKeys tracks only what we're waiting for (e.g. 'f', 'r', 'g', 'i', 'a' for text obj, 'm', "'", 'q', '@')
// count and operator are stored separately in pending and NOT re-parsed.

export function parseKeySequence(pending: PendingCommand, key: string, inVisual: boolean): ParsedCommand | null {
  let { count, register, operator, pendingKeys } = pending;

  // If we have a pending multi-key waiting for its arg
  if (pendingKeys === 'r') {
    return { count: count || 1, register, operator: 'r', motion: '', motionArg: key, textObject: '', complete: true };
  }
  if (pendingKeys === 'f' || pendingKeys === 't' || pendingKeys === 'F' || pendingKeys === 'T') {
    return { count: count || 1, register, operator, motion: pendingKeys, motionArg: key, textObject: '', complete: true };
  }
  if (pendingKeys === 'g') {
    if (key === 'g') return { count: count || 0, register, operator, motion: 'gg', motionArg: '', textObject: '', complete: true };
    return null; // invalid
  }
  if (pendingKeys === 'i' || pendingKeys === 'a') {
    // Text object second char
    if (TEXT_OBJ_TYPES.has(key)) {
      return { count: count || 1, register, operator, motion: '', motionArg: '', textObject: pendingKeys + key, complete: true };
    }
    return null;
  }
  if (pendingKeys === 'm') {
    return { count: 1, register, operator: 'm', motion: '', motionArg: key, textObject: '', complete: true };
  }
  if (pendingKeys === "'") {
    return { count: 1, register, operator: "'", motion: '', motionArg: key, textObject: '', complete: true };
  }
  if (pendingKeys === 'q') {
    return { count: 1, register, operator: 'q', motion: '', motionArg: key, textObject: '', complete: true };
  }
  if (pendingKeys === '@') {
    return { count: count || 1, register, operator: '@', motion: '', motionArg: key, textObject: '', complete: true };
  }

  // Count prefix
  if (key >= '1' && key <= '9') {
    return { count: count * 10 + parseInt(key), register, operator, motion: '', motionArg: '', textObject: '', complete: false };
  }
  if (key === '0' && count > 0) {
    return { count: count * 10, register, operator, motion: '', motionArg: '', textObject: '', complete: false };
  }

  // Operator waiting for motion
  if (operator) {
    // Doubled operator (dd, cc, yy)
    if (key === operator) {
      return { count: count || 1, register, operator, motion: '_', motionArg: '', textObject: '', complete: true };
    }
    // Motion after operator
    if (MOTIONS.has(key)) {
      return { count: count || 1, register, operator, motion: key, motionArg: '', textObject: '', complete: true };
    }
    // Text object after operator
    if (key === 'i' || key === 'a') {
      return { count: count || 1, register, operator, motion: '', motionArg: '', textObject: '', complete: false };
      // pendingKeys will be set by caller (VimState) - actually we return incomplete here,
      // but we need to indicate pendingKeys. Let me rethink...
    }
    // Char motions after operator
    if (CHAR_MOTIONS.has(key)) {
      return { count: count || 1, register, operator, motion: '', motionArg: '', textObject: '', complete: false };
    }
    // gg after operator
    if (key === 'g') {
      return { count: count || 0, register, operator, motion: '', motionArg: '', textObject: '', complete: false };
    }
    return null;
  }

  // No operator yet, no pending
  // In visual mode, operators are immediately complete (they act on selection)
  if (inVisual && (OPERATORS.has(key) || key === 'x')) {
    return { count: count || 1, register, operator: key, motion: '', motionArg: '', textObject: '', complete: true };
  }

  // Operators
  if (OPERATORS.has(key)) {
    return { count, register, operator: key, motion: '', motionArg: '', textObject: '', complete: false };
  }

  // Motions
  if (MOTIONS.has(key)) {
    return { count: count || 1, register, operator: '', motion: key, motionArg: '', textObject: '', complete: true };
  }

  // Char motions
  if (CHAR_MOTIONS.has(key)) {
    return { count: count || 1, register, operator: '', motion: '', motionArg: '', textObject: '', complete: false };
  }

  // gg
  if (key === 'g') {
    return { count, register, operator: '', motion: '', motionArg: '', textObject: '', complete: false };
  }

  // r
  if (key === 'r') {
    return { count: count || 1, register, operator: '', motion: '', motionArg: '', textObject: '', complete: false };
  }

  // Simple commands
  if (SIMPLE_COMMANDS.has(key)) {
    return { count: count || 1, register, operator: key, motion: '', motionArg: '', textObject: '', complete: true };
  }

  // Insert commands
  if (INSERT_COMMANDS.has(key) && !inVisual) {
    return { count: count || 1, register, operator: key, motion: '', motionArg: '', textObject: '', complete: true };
  }

  // Visual
  if (key === 'v') return { count: 1, register, operator: 'v', motion: '', motionArg: '', textObject: '', complete: true };
  if (key === 'V') return { count: 1, register, operator: 'V', motion: '', motionArg: '', textObject: '', complete: true };

  // Search
  if (key === '/') return { count: 1, register, operator: '/', motion: '', motionArg: '', textObject: '', complete: true };

  // Mark/macro starters
  if (key === 'm' || key === "'" || key === 'q' || key === '@') {
    return { count: count || 1, register, operator: '', motion: '', motionArg: '', textObject: '', complete: false };
  }

  return null;
}
