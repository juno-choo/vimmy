# VimQuest

An interactive Vim learning game built with React, TypeScript, and a custom Vim engine. 30 progressive levels teach Vim commands from basic movement to marks and macros.

## Features

- **Custom Vim engine** — ~40 commands implemented from scratch (no external Vim libraries)
- **30 levels** across 10 groups: Movement, Editing, Navigation, Text Objects, Visual Mode, Search, Registers, Undo/Redo, Marks, Macros
- **Gamification** — star ratings, combo streaks, WPM/accuracy tracking, animated sprite companion
- **Resizable panels** — drag to resize the terminal, instructions, cheat sheet, analytics, and progress map
- **Dark/light theme** — Catppuccin Mocha (dark) and Latte (light) with toggle and localStorage persistence
- **Onboarding** — first-time welcome overlay for new users
- **Progress persistence** — stars and best scores saved to localStorage

## Getting Started

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Type Vim commands directly — the editor responds in real time.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npx vite build` | Production build |
| `npx vitest run` | Run engine tests (27 tests) |

## Architecture

```
KeyboardEvent → useKeyCapture → gameStore.processKey → VimState.processKey
  → keyParser (count/operator/motion state machine)
  → dispatcher (buffer/cursor/mode mutations)
  → immutable VimStateSnapshot → React re-render
  → validator (win condition) → analytics (keystroke tracking)
```

### Key Directories

```
src/
├── engine/          # Vim engine core (VimState, keyParser, dispatcher, buffer, cursor, etc.)
├── components/      # React UI (Layout, TerminalPanel, ProgressMap, ThemeToggle, etc.)
├── store/           # Zustand store (game state, analytics, localStorage sync)
├── levels/          # 30 level definitions, validator, types
└── hooks/           # useKeyCapture keyboard hook
```

## Tech Stack

- React + TypeScript
- Vite
- Zustand (state management)
- react-resizable-panels (layout)
- Catppuccin (color theme)
