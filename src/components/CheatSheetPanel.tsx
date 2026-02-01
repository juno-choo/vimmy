import { useGameStore } from '../store/gameStore';
import { levels } from '../levels/registry';

const ALL_COMMANDS: Record<string, string> = {
  'h': 'Move left', 'j': 'Move down', 'k': 'Move up', 'l': 'Move right',
  'w': 'Next word', 'b': 'Prev word', 'e': 'End of word',
  '0': 'Line start', '$': 'Line end', '^': 'First non-blank',
  'gg': 'File start', 'G': 'File end',
  'i': 'Insert before', 'a': 'Insert after', 'I': 'Insert line start', 'A': 'Insert line end',
  'o': 'Open below', 'O': 'Open above',
  'x': 'Delete char', 'r': 'Replace char', 'dd': 'Delete line', 'yy': 'Yank line',
  'p': 'Paste after', 'P': 'Paste before', 'J': 'Join lines', 'u': 'Undo',
  'dw': 'Delete word', 'cw': 'Change word', 'd$': 'Delete to EOL',
  'v': 'Visual mode', 'V': 'Visual line',
  'iw': 'Inner word', 'aw': 'A word', 'i"': 'Inner quotes', 'i(': 'Inner parens',
  '/': 'Search', 'm': 'Set mark', "'": 'Jump to mark', 'q': 'Record macro', '@': 'Play macro',
  'Escape': 'Exit mode',
};

export function CheatSheetPanel() {
  const currentLevelIndex = useGameStore(s => s.currentLevelIndex);
  const currentLevel = useGameStore(s => s.currentLevel);

  // Gather all commands learned up to current level
  const learnedCommands = new Set<string>();
  for (let i = 0; i <= currentLevelIndex; i++) {
    for (const cmd of levels[i].allowedCommands) learnedCommands.add(cmd);
  }

  const newSet = new Set(currentLevel.newCommands);

  return (
    <div className="cheatsheet-panel">
      <div className="panel-header"><h3>Cheat Sheet</h3></div>
      <div className="cheatsheet-grid">
        {Object.entries(ALL_COMMANDS).map(([cmd, desc]) => {
          const learned = learnedCommands.has(cmd);
          const isNew = newSet.has(cmd);
          if (!learned) return null;
          return (
            <div key={cmd} className={`cheatsheet-item ${isNew ? 'new-command' : ''}`}>
              <kbd>{cmd}</kbd>
              <span>{desc}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
