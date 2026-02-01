import { useState } from 'react';

function shouldShow(): boolean {
  try {
    return !localStorage.getItem('vim-quest-onboarded');
  } catch { return true; }
}

export function Onboarding() {
  const [visible, setVisible] = useState(shouldShow);

  if (!visible) return null;

  const dismiss = () => {
    try { localStorage.setItem('vim-quest-onboarded', '1'); } catch {}
    setVisible(false);
  };

  return (
    <div className="onboarding-overlay" onClick={dismiss}>
      <div className="onboarding-card" onClick={e => e.stopPropagation()}>
        <h1>VimQuest</h1>
        <p>Learn Vim commands through 30 interactive levels.</p>
        <ul>
          <li>Type Vim commands directly — the editor responds in real time</li>
          <li>Each level introduces new commands with hints available</li>
          <li>Earn up to 3 stars per level based on efficiency</li>
          <li>Track your stats: WPM, accuracy, and combo streaks</li>
        </ul>
        <p>Start with <strong>h j k l</strong> to move the cursor.</p>
        <button onClick={dismiss}>Start Learning</button>
      </div>
    </div>
  );
}
