import React from 'react';
import type { Message, AgentState } from '@/shared/types';
import { ChatArea } from './ChatArea';
import { InputBox } from './InputBox';

interface FullPanelProps {
  messages: Message[];
  state: AgentState;
  onSubmit: (text: string) => void;
  onClose: () => void;
  onOpenSettings: () => void;
  position: { x: number; y: number };
  onDrag: (position: { x: number; y: number }) => void;
}

export const FullPanel: React.FC<FullPanelProps> = ({
  messages,
  state,
  onSubmit,
  onClose,
  onOpenSettings,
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
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenSettings}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="Open settings"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M19.4 15C19.2669 15.3016 19.2272 15.6362 19.286 15.9606C19.3448 16.285 19.4995 16.5843 19.73 16.82L19.79 16.89C19.976 17.0757 20.1235 17.2963 20.2241 17.5391C20.3248 17.7819 20.3766 18.0422 20.3766 18.305C20.3766 18.5678 20.3248 18.8281 20.2241 19.0709C20.1235 19.3137 19.976 19.5343 19.79 19.72C19.6043 19.906 19.3837 20.0535 19.1409 20.1541C18.8981 20.2548 18.6378 20.3066 18.375 20.3066C18.1122 20.3066 17.8519 20.2548 17.6091 20.1541C17.3663 20.0535 17.1457 19.906 16.96 19.72L16.89 19.66C16.6543 19.4295 16.355 19.2748 16.0306 19.216C15.7062 19.1572 15.3716 19.1969 15.07 19.33C14.7742 19.4568 14.5219 19.6692 14.3439 19.9407C14.1659 20.2122 14.0701 20.5309 14.07 20.857V21C14.07 21.5304 13.8593 22.0391 13.4842 22.4142C13.1091 22.7893 12.6004 23 12.07 23C11.5396 23 11.0309 22.7893 10.6558 22.4142C10.2807 22.0391 10.07 21.5304 10.07 21V20.91C10.0664 20.5757 9.96243 20.2507 9.77167 19.9766C9.58091 19.7025 9.31234 19.4916 9 19.3716C8.68766 19.2516 8.34636 19.2221 8.01778 19.2868C7.68921 19.3515 7.38798 19.5076 7.15199 19.7352L7.08999 19.79C6.90428 19.976 6.68368 20.1235 6.4409 20.2241C6.19811 20.3248 5.9378 20.3766 5.67499 20.3766C5.41218 20.3766 5.15187 20.3248 4.90909 20.2241C4.6663 20.1235 4.44571 19.976 4.25999 19.79C4.07402 19.6043 3.92652 19.3837 3.82586 19.1409C3.7252 18.8981 3.67334 18.6378 3.67334 18.375C3.67334 18.1122 3.7252 17.8519 3.82586 17.6091C3.92652 17.3663 4.07402 17.1457 4.25999 16.96L4.31999 16.89C4.55051 16.6543 4.70515 16.355 4.76397 16.0306C4.82279 15.7062 4.78302 15.3716 4.64999 15.07C4.52319 14.7742 4.31079 14.5219 4.03929 14.3439C3.76779 14.1659 3.44909 14.0701 3.12299 14.07H3.02999C2.49956 14.07 1.99085 13.8593 1.61578 13.4842C1.2407 13.1091 1.02999 12.6004 1.02999 12.07C1.02999 11.5396 1.2407 11.0309 1.61578 10.6558C1.99085 10.2807 2.49956 10.07 3.02999 10.07H3.11999C3.45432 10.0664 3.77931 9.96243 4.05341 9.77167C4.32751 9.58091 4.53836 9.31234 4.65839 9C4.77842 8.68766 4.80794 8.34636 4.74322 8.01778C4.67849 7.68921 4.5224 7.38798 4.29476 7.15199L4.23499 7.08999C4.04901 6.90428 3.90151 6.68368 3.80086 6.4409C3.7002 6.19811 3.64834 5.9378 3.64834 5.67499C3.64834 5.41218 3.7002 5.15187 3.80086 4.90909C3.90151 4.6663 4.04901 4.44571 4.23499 4.25999C4.42071 4.07402 4.64131 3.92652 4.88409 3.82586C5.12687 3.7252 5.38718 3.67334 5.64999 3.67334C5.9128 3.67334 6.17311 3.7252 6.4159 3.82586C6.65868 3.92652 6.87928 4.07402 7.06499 4.25999L7.12499 4.31999C7.36058 4.55051 7.65986 4.70515 7.98428 4.76397C8.3087 4.82279 8.64328 4.78302 8.94499 4.64999H9.02999C9.32578 4.52319 9.57809 4.31079 9.7561 4.03929C9.93411 3.76779 10.0299 3.44909 10.03 3.12299V3.02999C10.03 2.49956 10.2407 1.99085 10.6158 1.61578C10.9909 1.2407 11.4996 1.02999 12.03 1.02999C12.5604 1.02999 13.0691 1.2407 13.4442 1.61578C13.8193 1.99085 14.03 2.49956 14.03 3.02999V3.11999C14.0301 3.44609 14.1259 3.76479 14.3039 4.03629C14.4819 4.30779 14.7342 4.52019 15.03 4.64699C15.3316 4.78002 15.6662 4.81979 15.9906 4.76097C16.315 4.70215 16.6143 4.54751 16.85 4.31699L16.91 4.25699C17.0957 4.07101 17.3163 3.92351 17.5591 3.82286C17.8019 3.7222 18.0622 3.67034 18.325 3.67034C18.5878 3.67034 18.8481 3.7222 19.0909 3.82286C19.3337 3.92351 19.5543 4.07101 19.74 4.25699C19.926 4.44271 20.0735 4.66331 20.1741 4.90609C20.2748 5.14887 20.3267 5.40918 20.3267 5.67199C20.3267 5.9348 20.2748 6.19511 20.1741 6.4379C20.0735 6.68068 19.926 6.90128 19.74 7.08699L19.68 7.14699C19.4495 7.38258 19.2949 7.68186 19.236 8.00628C19.1772 8.3307 19.217 8.66528 19.35 8.96699V9.05199C19.4768 9.34778 19.6892 9.60009 19.9607 9.7781C20.2322 9.95611 20.5509 10.0519 20.877 10.052H21C21.5304 10.052 22.0391 10.2627 22.4142 10.6378C22.7893 11.0129 23 11.5216 23 12.052C23 12.5824 22.7893 13.0911 22.4142 13.4662C22.0391 13.8413 21.5304 14.052 21 14.052H20.91C20.5839 14.0521 20.2652 14.1479 19.9937 14.3259C19.7222 14.5039 19.5098 14.7562 19.383 15.052L19.4 15Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="Close panel"
          >
            <svg
              width="18"
              height="18"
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
