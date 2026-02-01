import React from 'react';

interface Props {
  text: string;
  lineNum: number;
  cursorLine: number;
  cursorCol: number;
  mode: string;
  visualStart: { line: number; col: number } | null;
  visualMode: string;
}

export const TerminalLine = React.memo(function TerminalLine({ text, lineNum, cursorLine, cursorCol, mode, visualStart, visualMode }: Props) {
  const isCursorLine = lineNum === cursorLine;
  const displayText = text || ' ';

  const isInVisualRange = (col: number): boolean => {
    if (!visualStart || (mode !== 'visual' && mode !== 'visual-line')) return false;
    if (mode === 'visual-line') {
      const minLine = Math.min(visualStart.line, cursorLine);
      const maxLine = Math.max(visualStart.line, cursorLine);
      return lineNum >= minLine && lineNum <= maxLine;
    }
    // character visual
    const startL = visualStart.line, startC = visualStart.col;
    const endL = cursorLine, endC = cursorCol;
    const [sL, sC, eL, eC] = startL < endL || (startL === endL && startC <= endC)
      ? [startL, startC, endL, endC] : [endL, endC, startL, startC];
    if (lineNum < sL || lineNum > eL) return false;
    if (sL === eL) return col >= sC && col <= eC;
    if (lineNum === sL) return col >= sC;
    if (lineNum === eL) return col <= eC;
    return true;
  };

  return (
    <div className="terminal-line" style={{ display: 'flex' }}>
      <span className="line-number">{String(lineNum + 1).padStart(3, ' ')} </span>
      <span className="line-content">
        {Array.from(displayText).map((ch, i) => {
          const isCursor = isCursorLine && i === cursorCol;
          const isVisual = isInVisualRange(i);
          let className = '';
          if (isCursor) className = `cursor cursor-${mode}`;
          else if (isVisual) className = 'visual-highlight';
          return <span key={i} className={className}>{ch}</span>;
        })}
        {isCursorLine && cursorCol >= displayText.length && (
          <span className={`cursor cursor-${mode}`}>{' '}</span>
        )}
      </span>
    </div>
  );
});
