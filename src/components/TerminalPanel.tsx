import { useGameStore } from '../store/gameStore';
import { TerminalLine } from './TerminalLine';
import { SpriteCharacter } from './SpriteCharacter';
import { ComboCounter } from './ComboCounter';

export function TerminalPanel() {
  const snapshot = useGameStore(s => s.snapshot);
  const { buffer, cursor, mode, visualStart } = snapshot;

  return (
    <div className="terminal-panel">
      <div className="terminal-header">Editor</div>
      <div className="terminal-body">
        {buffer.map((line, i) => (
          <TerminalLine
            key={i}
            text={line}
            lineNum={i}
            cursorLine={cursor.line}
            cursorCol={cursor.col}
            mode={mode}
            visualStart={visualStart}
            visualMode={mode}
          />
        ))}
        <div className="terminal-overlay">
          <SpriteCharacter />
          <ComboCounter />
        </div>
      </div>
      <StatusBar />
    </div>
  );
}

function StatusBar() {
  const snapshot = useGameStore(s => s.snapshot);
  const { mode, cursor, statusMessage, commandBuffer, pending } = snapshot;

  const modeLabel = mode.toUpperCase();
  const pendingDisplay = pending.pendingKeys || '';

  return (
    <div className={`status-bar mode-${mode}`}>
      <span className="mode-indicator">-- {modeLabel} --</span>
      <span className="status-middle">{statusMessage || commandBuffer || pendingDisplay}</span>
      <span className="cursor-position">{cursor.line + 1}:{cursor.col + 1}</span>
    </div>
  );
}
