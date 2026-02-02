import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { TerminalPanel } from './TerminalPanel';
import { InstructionPanel } from './InstructionPanel';
import { CheatSheetPanel } from './CheatSheetPanel';
import { AnalyticsPanel } from './AnalyticsPanel';
import { ProgressMap } from './ProgressMap';
import { LevelComplete } from './LevelComplete';

export function Layout() {
  return (
    <div className="app-layout">
      <div className="top-bar">
        <ProgressMap />
      </div>

      <PanelGroup direction="horizontal" autoSaveId="vim-quest-main">
        {/* Left column: Instructions + CheatSheet */}
        <Panel defaultSize={35} minSize={15}>
          <PanelGroup direction="vertical" autoSaveId="vim-quest-left-v">
            <Panel defaultSize={60} minSize={20}>
              <InstructionPanel />
            </Panel>
            <PanelResizeHandle className="resize-handle-v" />
            <Panel defaultSize={40} minSize={15}>
              <CheatSheetPanel />
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="resize-handle-h" />

        {/* Right column: Terminal + Analytics */}
        <Panel defaultSize={65}>
          <PanelGroup direction="vertical" autoSaveId="vim-quest-right-v">
            <Panel defaultSize={80} minSize={30}>
              <TerminalPanel />
            </Panel>
            <PanelResizeHandle className="resize-handle-v" />
            <Panel defaultSize={20} minSize={10}>
              <AnalyticsPanel />
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>

      <LevelComplete />
    </div>
  );
}
