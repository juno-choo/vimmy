# VimQuest Handoff Document

## Project Overview

VimQuest is an interactive Vim learning game built with React + TypeScript, Vite, Zustand, and react-resizable-panels. It features a custom Vim engine (~40 commands, no external Vim libraries) and 30 progressive levels teaching Vim commands.

**Repo location:** `/Users/juno/vim-quest`

## Current State

The app builds successfully (`npx vite build`) and all 27 engine unit tests pass (`npx vitest run`). Phases 1-5 of the 6-phase plan are complete. Phase 6 (Polish) is partially done.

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
- **Styles:** `src/App.css` — all styles, hardcoded Catppuccin dark theme via CSS custom properties

### Notable Implementation Details

- `verbatimModuleSyntax: true` in tsconfig — all type-only imports must use `import type`
- `react-resizable-panels` v4.5.7 exports `Group`, `Panel`, `Separator` (not `PanelGroup`/`PanelResizeHandle`)
- `cw` is special-cased in dispatcher to behave like `ce` (matching real Vim behavior) — `src/engine/dispatcher.ts:57`
- Macro stop-recording (`q`) is handled before the key parser in `VimState.processKey()` — `src/engine/VimState.ts:65-70`
- SpriteCharacter uses text-based emoji faces, not actual sprite sheets

## Completion Status

| Phase | Status | Notes |
|-------|--------|-------|
| 1. Engine Core | ✅ Complete | All engine modules + 27 passing tests |
| 2. Minimal Playable UI | ✅ Complete | Store used directly instead of a `useVimEngine` hook (minor deviation) |
| 3. Complete Vim Commands | ✅ Complete | No standalone `commandLine.ts` — search `/` is handled inline in VimState |
| 4. All 30 Levels | ✅ Complete | 30 levels across 10 groups with objectives, hints, star thresholds |
| 5. Gamification | ✅ Complete | Analytics, stars, combos, progress map, sprite, level-complete modal, localStorage |
| 6. Polish | ❌ Incomplete | See below |

### Phase 6 — What's Missing

1. **Dark/light theme toggle** — CSS has hardcoded dark theme in `:root` variables. No light variant, no toggle component, no `data-theme` switching.
2. **Onboarding overlay** — No first-time user welcome/tutorial screen exists.
3. **Responsive CSS** — No `@media` queries. Layout uses fixed panel percentages with no mobile/tablet adjustments.
4. **TerminalLine memoization** — ✅ Already done (`React.memo` in `src/components/TerminalLine.tsx:13`).

## Commands

- `npm run dev` — start dev server
- `npx vite build` — production build
- `npx vitest run` — run all engine tests (27 tests)

## No Known Bugs

All tests pass, build succeeds.
