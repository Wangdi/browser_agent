import React from 'react';
import { FloatingOrb } from './components/FloatingOrb';
import { MiniPanel } from './components/MiniPanel';
import { FullPanel } from './components/FullPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { useAgent } from './hooks/useAgent';
import { useStorage } from './hooks/useStorage';

type PanelMode = 'hidden' | 'mini' | 'full' | 'settings';

export const App: React.FC = () => {
  const { messages, state, sendMessage } = useAgent();
  const [orbPosition, setOrbPosition] = useStorage('orbPosition', {
    x: window.innerWidth - 70,
    y: window.innerHeight - 70,
  });
  const [panelPosition, setPanelPosition] = useStorage('panelPosition', {
    x: window.innerWidth - 420,
    y: 20,
  });
  const [panelMode, setPanelMode] = React.useState<PanelMode>('hidden');

  const handleOrbClick = () => {
    setPanelMode((prev) => (prev === 'hidden' ? 'mini' : 'hidden'));
  };

  const handleQuickAction = (action: string) => {
    if (action === 'summarize') {
      sendMessage('Please summarize this page');
    } else if (action === 'translate') {
      sendMessage('Translate the selected text to Chinese');
    }
    setPanelMode('full');
  };

  const handleExpand = () => {
    setPanelMode('full');
  };

  const handleOpenSettings = () => {
    setPanelMode('settings');
  };

  const handleClose = () => {
    setPanelMode('hidden');
  };

  const handleSubmit = (text: string) => {
    sendMessage(text);
  };

  // Adjust panel position to stay within viewport
  const adjustedPanelPosition = React.useMemo(() => {
    return {
      x: Math.max(0, Math.min(panelPosition.x, window.innerWidth - 400)),
      y: Math.max(0, Math.min(panelPosition.y, window.innerHeight - 100)),
    };
  }, [panelPosition]);

  return (
    <div id="browser-agent-root">
      <FloatingOrb
        state={state}
        position={orbPosition}
        onClick={handleOrbClick}
        onDrag={setOrbPosition}
      />

      {panelMode === 'mini' && (
        <MiniPanel
          onExpand={handleExpand}
          onQuickAction={handleQuickAction}
        />
      )}

      {panelMode === 'full' && (
        <FullPanel
          messages={messages}
          state={state}
          onSubmit={handleSubmit}
          onClose={handleClose}
          onOpenSettings={handleOpenSettings}
          position={adjustedPanelPosition}
          onDrag={setPanelPosition}
        />
      )}

      {panelMode === 'settings' && (
        <SettingsPanel onClose={() => setPanelMode('full')} />
      )}
    </div>
  );
};
