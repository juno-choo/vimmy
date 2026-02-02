# VimQuest Handoff Document

## Project Overview

VimQuest is an interactive Vim learning game built with React + TypeScript, Vite, Zustand, and react-resizable-panels. It features a custom Vim engine (~40 commands, no external Vim libraries) and 30 progressive levels teaching Vim commands.

**Repo location:** `/Users/juno/vim-quest`

## Current State

The app builds successfully (`npx vite build`) and all 27 engine unit tests pass (`npx vitest run`). All 6 phases of the build plan are complete, including Phase 6 Polish.

## Architecture

```
KeyboardEvent → useKeyCapture → gameStore.processKey(key) → VimState.processKey(key)
  → keyParser state machine accumulates partial sequences
  → dispatcher resolves → mutates buffer/cursor/mode
  → returns immutable VimStateSnapshot → React re-renders
  → validator checks win condition → analytics records keystroke
```

The engine (`src/engine/`) is mutable internally but exposes immutable snapshots to React. Undo is a stack of snapshots (cap 100).

### Key Files

- **Engine core:** `src/engine/VimState.ts` — top-level orchestrator, `processKey()` entry point
- **Key parser:** `src/engine/keyParser.ts` — state machine that accumulates count/operator/motion sequences
- **Dispatcher:** `src/engine/dispatcher.ts` — resolves parsed commands into buffer mutations for normal and visual modes
- **Store:** `src/store/gameStore.ts` — Zustand store managing engine instance, level state, analytics, combo tracking, localStorage persistence
- **Levels:** `src/levels/registry.ts` — all 30 levels as data (10 groups: Movement → Marks/Macros)
- **Layout:** `src/components/Layout.tsx` — resizable 3-column panel grid using `react-resizable-panels` (note: API uses `Group`/`Separator` not `PanelGroup`/`PanelResizeHandle` — aliased on import)
- **Level navigation:** `src/components/ProgressMap.tsx` — top bar with `<`/`>` nav buttons, clickable level text that opens a grouped level picker popup
- **Styles:** `src/App.css` — all styles, Catppuccin dark/light themes via CSS custom properties + `data-theme` attribute

### Notable Implementation Details

- `verbatimModuleSyntax: true` in tsconfig — all type-only imports must use `import type`
- `react-resizable-panels` v4.5.7 exports `Group`, `Panel`, `Separator` (not `PanelGroup`/`PanelResizeHandle`)
- `cw` is special-cased in dispatcher to behave like `ce` (matching real Vim behavior) — `src/engine/dispatcher.ts:57`
- Macro stop-recording (`q`) is handled before the key parser in `VimState.processKey()` — `src/engine/VimState.ts:65-70`
- SpriteCharacter uses text-based emoji faces, not actual sprite sheets
- Level picker (`src/components/ProgressMap.tsx`) uses Escape key and outside-click to close; levels are locked/unlocked based on previous level completion in `progress` store

## Completion Status

| Phase | Status | Notes |
|-------|--------|-------|
| 1. Engine Core | ✅ Complete | All engine modules + 27 passing tests |
| 2. Minimal Playable UI | ✅ Complete | Store used directly instead of a `useVimEngine` hook (minor deviation) |
| 3. Complete Vim Commands | ✅ Complete | No standalone `commandLine.ts` — search `/` is handled inline in VimState |
| 4. All 30 Levels | ✅ Complete | 30 levels across 10 groups with objectives, hints, star thresholds |
| 5. Gamification | ✅ Complete | Analytics, stars, combos, progress map, sprite, level-complete modal, localStorage |
| 6. Polish | ✅ Complete | Theme toggle, onboarding, responsive CSS, level navigation/picker |

### Recent Changes (This Session)

**Level Navigation & Picker** — Added to `src/components/ProgressMap.tsx`:
- `<` / `>` arrow buttons for sequential level navigation (disabled at bounds)
- Clickable level text that toggles an absolutely-positioned dropdown picker
- Picker lists all 30 levels grouped by `level.group` (10 groups)
- Levels show completed (green ✓), current (accent highlight), or locked (dimmed 🔒) states
- Lock logic: level 0 always unlocked, others require previous level's `progress[id].completed`
- CSS styles at `src/App.css:391-460`: `.progress-nav-btn`, `.progress-level-btn`, `.level-picker-popup`, `.picker-group-label`, `.picker-item` with `.completed`/`.locked`/`.current` variants

## Suggested UI/UX Improvements

1. **Keyboard shortcuts for level nav** — Allow `[` / `]` or similar bindings (outside the Vim editor) to navigate levels without mouse, matching the game's keyboard-first ethos.

2. **Star display in picker** — Show earned stars (0-3) next to completed levels in the picker popup, giving players a reason to revisit levels for better scores.

3. **Progress percentage / progress bar** — Add an overall completion indicator (e.g., "12/30 levels" or a thin progress bar) visible in the top bar or picker header.

4. **Animated transitions between levels** — Currently `loadLevel` is instant; a brief fade or slide transition would make level changes feel smoother.

5. **Sound effects / haptic feedback** — Optional keystroke sounds, combo hit sounds, and level-complete fanfare would increase engagement. Should be off by default with a toggle.

6. **Undo visual feedback** — When `u` is pressed, there's no visual indication that undo happened. A brief flash or toast ("Undone") would help.

7. **Command-line mode visual** — The `:` and `/` command input could be styled more prominently (bottom-of-terminal bar like real Vim) rather than inline.

8. **Mobile/touch support** — While responsive CSS exists, there's no on-screen keyboard or touch gesture support. A virtual key overlay for mobile would make the game playable on phones/tablets.

9. **Level search/filter in picker** — With 30 levels, a small search input at the top of the picker popup would help users find specific levels quickly.

10. **Persistent panel layout** — Save resizable panel sizes to localStorage so users don't have to re-adjust panels each session.

## Commands

- `npm run dev` — start dev server
- `npx vite build` — production build
- `npx vitest run` — run all engine tests (27 tests)

## No Known Bugs

All tests pass, build succeeds.
