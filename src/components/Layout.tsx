import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { TerminalPanel } from './TerminalPanel';
import { InstructionPanel } from './InstructionPanel';
import { CheatSheetPanel } from './CheatSheetPanel';
import { AnalyticsPanel } from './AnalyticsPanel';
import { ProgressMap } from './ProgressMap';
import { SpriteCharacter } from './SpriteCharacter';
import { ComboCounter } from './ComboCounter';
import { LevelComplete } from './LevelComplete';

export function Layout() {
  return (
    <div className="app-layout">
      <PanelGroup direction="horizontal" autoSaveId="vim-quest-main">
        {/* Left column: Progress + Cheat Sheet */}
        <Panel defaultSize={20} minSize={15}>
          <PanelGroup direction="vertical" autoSaveId="vim-quest-left">
            <Panel defaultSize={50} minSize={20}>
              <ProgressMap />
            </Panel>
            <PanelResizeHandle className="resize-handle-v" />
            <Panel defaultSize={50} minSize={20}>
              <CheatSheetPanel />
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="resize-handle-h" />

        {/* Center: Terminal + Instructions */}
        <Panel defaultSize={50} minSize={30}>
          <PanelGroup direction="vertical" autoSaveId="vim-quest-center">
            <Panel defaultSize={65} minSize={30}>
              <TerminalPanel />
            </Panel>
            <PanelResizeHandle className="resize-handle-v" />
            <Panel defaultSize={35} minSize={15}>
              <InstructionPanel />
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="resize-handle-h" />

        {/* Right: Analytics + Sprite + Combo */}
        <Panel defaultSize={30} minSize={15}>
          <PanelGroup direction="vertical" autoSaveId="vim-quest-right">
            <Panel defaultSize={50} minSize={20}>
              <AnalyticsPanel />
            </Panel>
            <PanelResizeHandle className="resize-handle-v" />
            <Panel defaultSize={50} minSize={20}>
              <div className="right-bottom">
                <SpriteCharacter />
                <ComboCounter />
              </div>
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>

      <LevelComplete />
    </div>
  );
}
