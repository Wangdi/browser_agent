import React from 'react';

interface MiniPanelProps {
  onExpand: () => void;
  onQuickAction: (action: string) => void;
}

export const MiniPanel: React.FC<MiniPanelProps> = ({
  onExpand,
  onQuickAction,
}) => {
  return (
    <div className="agent-panel mini-panel">
      <div className="p-3 border-b border-gray-200 flex justify-between items-center">
        <span className="font-medium text-gray-700">Browser Agent</span>
        <button
          onClick={onExpand}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Expand panel"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M15 3H21V9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9 21H3V15"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M21 3L14 10"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M3 21L10 14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="p-3">
        <div className="flex gap-2">
          <button
            onClick={() => onQuickAction('summarize')}
            className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200
                       rounded-lg text-sm text-gray-700 transition-colors"
          >
            Summarize
          </button>
          <button
            onClick={() => onQuickAction('translate')}
            className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200
                       rounded-lg text-sm text-gray-700 transition-colors"
          >
            Translate
          </button>
        </div>
      </div>
    </div>
  );
};
