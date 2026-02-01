import { describe, it, expect } from 'vitest';
import { VimState } from '../VimState';

function keys(vim: VimState, ...keys: string[]) {
  let snap;
  for (const k of keys) {
    for (const ch of k.length > 1 ? [k] : k.split('')) {
      snap = vim.processKey(ch);
    }
  }
  return snap!;
}

describe('VimState', () => {
  describe('basic motions', () => {
    it('hjkl moves cursor', () => {
      const vim = new VimState(['hello', 'world', 'test!']);
      let s = keys(vim, 'l', 'l');
      expect(s.cursor).toEqual({ line: 0, col: 2 });
      s = keys(vim, 'j');
      expect(s.cursor).toEqual({ line: 1, col: 2 });
      s = keys(vim, 'h');
      expect(s.cursor).toEqual({ line: 1, col: 1 });
      s = keys(vim, 'k');
      expect(s.cursor).toEqual({ line: 0, col: 1 });
    });

    it('w moves to next word', () => {
      const vim = new VimState(['hello world test']);
      let s = keys(vim, 'w');
      expect(s.cursor.col).toBe(6);
      s = keys(vim, 'w');
      expect(s.cursor.col).toBe(12);
    });

    it('b moves to previous word', () => {
      const vim = new VimState(['hello world test']);
      vim.processKey('$');
      let s = keys(vim, 'b');
      expect(s.cursor.col).toBe(12);
    });

    it('e moves to end of word', () => {
      const vim = new VimState(['hello world']);
      let s = keys(vim, 'e');
      expect(s.cursor.col).toBe(4);
    });

    it('0 and $ move to line boundaries', () => {
      const vim = new VimState(['hello world']);
      keys(vim, 'l', 'l');
      let s = keys(vim, '$');
      expect(s.cursor.col).toBe(10);
      s = keys(vim, '0');
      expect(s.cursor.col).toBe(0);
    });

    it('gg and G move to file boundaries', () => {
      const vim = new VimState(['one', 'two', 'three']);
      let s = keys(vim, 'G');
      expect(s.cursor.line).toBe(2);
      s = keys(vim, 'g', 'g');
      expect(s.cursor.line).toBe(0);
    });
  });

  describe('insert mode', () => {
    it('i enters insert mode and types text', () => {
      const vim = new VimState(['hello']);
      keys(vim, 'i');
      expect(vim.snapshot().mode).toBe('insert');
      let s = keys(vim, 'H', 'i', 'Escape');
      expect(s.mode).toBe('normal');
      expect(s.buffer[0]).toBe('Hihello');
    });

    it('a appends after cursor', () => {
      const vim = new VimState(['ab']);
      keys(vim, 'a', 'X', 'Escape');
      expect(vim.snapshot().buffer[0]).toBe('aXb');
    });

    it('o opens line below', () => {
      const vim = new VimState(['first', 'second']);
      keys(vim, 'o');
      expect(vim.snapshot().mode).toBe('insert');
      keys(vim, 'n', 'e', 'w', 'Escape');
      expect(vim.snapshot().buffer).toEqual(['first', 'new', 'second']);
    });

    it('O opens line above', () => {
      const vim = new VimState(['first']);
      keys(vim, 'O', 'a', 'b', 'Escape');
      expect(vim.snapshot().buffer).toEqual(['ab', 'first']);
    });

    it('A appends at end of line', () => {
      const vim = new VimState(['hi']);
      keys(vim, 'A', '!', 'Escape');
      expect(vim.snapshot().buffer[0]).toBe('hi!');
    });
  });

  describe('delete commands', () => {
    it('x deletes char under cursor', () => {
      const vim = new VimState(['abc']);
      keys(vim, 'l', 'x');
      expect(vim.snapshot().buffer[0]).toBe('ac');
    });

    it('dd deletes current line', () => {
      const vim = new VimState(['one', 'two', 'three']);
      keys(vim, 'j', 'd', 'd');
      expect(vim.snapshot().buffer).toEqual(['one', 'three']);
    });

    it('dw deletes word', () => {
      const vim = new VimState(['hello world']);
      keys(vim, 'd', 'w');
      expect(vim.snapshot().buffer[0]).toBe('world');
    });
  });

  describe('yank and paste', () => {
    it('yy and p duplicates line', () => {
      const vim = new VimState(['hello']);
      keys(vim, 'y', 'y', 'p');
      expect(vim.snapshot().buffer).toEqual(['hello', 'hello']);
    });
  });

  describe('change', () => {
    it('cw changes word', () => {
      const vim = new VimState(['bad word']);
      keys(vim, 'c', 'w', 'g', 'o', 'o', 'd', 'Escape');
      expect(vim.snapshot().buffer[0]).toBe('good word');
    });
  });

  describe('replace', () => {
    it('r replaces character', () => {
      const vim = new VimState(['abc']);
      keys(vim, 'l', 'r', 'X');
      expect(vim.snapshot().buffer[0]).toBe('aXc');
    });
  });

  describe('undo', () => {
    it('u undoes last change', () => {
      const vim = new VimState(['hello']);
      keys(vim, 'x');
      expect(vim.snapshot().buffer[0]).toBe('ello');
      keys(vim, 'u');
      expect(vim.snapshot().buffer[0]).toBe('hello');
    });
  });

  describe('visual mode', () => {
    it('v selects and d deletes', () => {
      const vim = new VimState(['abcdef']);
      keys(vim, 'l', 'v', 'l', 'l', 'd');
      expect(vim.snapshot().buffer[0]).toBe('aef');
    });

    it('V selects line and d deletes', () => {
      const vim = new VimState(['one', 'two', 'three']);
      keys(vim, 'j', 'V', 'd');
      expect(vim.snapshot().buffer).toEqual(['one', 'three']);
    });
  });

  describe('text objects', () => {
    it('diw deletes inner word', () => {
      const vim = new VimState(['hello world']);
      keys(vim, 'd', 'i', 'w');
      expect(vim.snapshot().buffer[0]).toBe(' world');
    });
  });

  describe('search', () => {
    it('/ searches forward', () => {
      const vim = new VimState(['aaa bbb ccc']);
      keys(vim, '/', 'b', 'b', 'b', 'Enter');
      expect(vim.snapshot().cursor.col).toBe(4);
    });
  });

  describe('marks', () => {
    it('ma sets mark, \'a jumps to it', () => {
      const vim = new VimState(['one', 'two', 'three']);
      keys(vim, 'm', 'a', 'j', 'j');
      expect(vim.snapshot().cursor.line).toBe(2);
      keys(vim, "'", 'a');
      expect(vim.snapshot().cursor.line).toBe(0);
    });
  });

  describe('macros', () => {
    it('qa records and @a plays', () => {
      const vim = new VimState(['aaa', 'bbb', 'ccc', 'ddd']);
      // Record: delete line
      keys(vim, 'q', 'a', 'd', 'd', 'q');
      expect(vim.snapshot().buffer).toEqual(['bbb', 'ccc', 'ddd']);
      // Play
      keys(vim, '@', 'a');
      expect(vim.snapshot().buffer).toEqual(['ccc', 'ddd']);
    });
  });

  describe('join', () => {
    it('J joins lines', () => {
      const vim = new VimState(['hello', 'world']);
      keys(vim, 'J');
      expect(vim.snapshot().buffer).toEqual(['hello world']);
    });
  });

  describe('counts', () => {
    it('3j moves down 3', () => {
      const vim = new VimState(['a', 'b', 'c', 'd', 'e']);
      keys(vim, '3', 'j');
      expect(vim.snapshot().cursor.line).toBe(3);
    });

    it('2dd deletes 2 lines', () => {
      const vim = new VimState(['a', 'b', 'c', 'd']);
      keys(vim, '2', 'd', 'd');
      expect(vim.snapshot().buffer).toEqual(['c', 'd']);
    });
  });
});
