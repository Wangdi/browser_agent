import React from 'react';
import type { Message, AgentState } from '@/shared/types';
import { ChatArea } from './ChatArea';
import { InputBox } from './InputBox';

interface FullPanelProps {
  messages: Message[];
  state: AgentState;
  onSubmit: (text: string) => void;
  onClose: () => void;
  position: { x: number; y: number };
  onDrag: (position: { x: number; y: number }) => void;
}

export const FullPanel: React.FC<FullPanelProps> = ({
  messages,
  state,
  onSubmit,
  onClose,
  position,
  onDrag,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragOffset, setDragOffset] = React.useState({ x: 0, y: 0 });

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
    e.preventDefault();
  };

  const handleMouseMove = React.useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      onDrag({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      });
    },
    [isDragging, dragOffset, onDrag]
  );

  const handleMouseUp = React.useCallback(() => {
    setIsDragging(false);
  }, []);

  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const stateIndicator = {
    idle: 'Ready',
    thinking: 'Thinking...',
    acting: 'Working...',
    confirming: 'Needs confirmation',
    error: 'Error',
  };

  const stateColor = {
    idle: 'text-gray-400',
    thinking: 'text-blue-500',
    acting: 'text-green-500',
    confirming: 'text-orange-500',
    error: 'text-red-500',
  };

  return (
    <div
      className="agent-panel full-panel"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      {/* Header */}
      <div
        className="p-3 border-b border-gray-200 flex justify-between items-center cursor-move"
        onMouseDown={handleHeaderMouseDown}
      >
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-700">Browser Agent</span>
          <span className={`text-xs ${stateColor[state]}`}>
            {stateIndicator[state]}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Close panel"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M6 6L18 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Chat Area */}
      <ChatArea messages={messages} />

      {/* Input */}
      <InputBox
        onSubmit={onSubmit}
        disabled={state === 'thinking' || state === 'acting'}
        placeholder={
          state === 'thinking'
            ? 'Agent is thinking...'
            : 'Type a message...'
        }
      />
    </div>
  );
};
