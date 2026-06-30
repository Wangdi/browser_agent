import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FullPanel } from '@/ui/components/FullPanel';
import type { Message, AgentState } from '@/shared/types';

describe('FullPanel', () => {
  const mockOnSubmit = vi.fn();
  const mockOnClose = vi.fn();
  const mockOnDrag = vi.fn();
  const mockOnOpenSettings = vi.fn();
  const defaultPosition = { x: 100, y: 100 };

  const createMessage = (id: string, role: 'user' | 'assistant', content: string): Message => ({
    id,
    role,
    content,
    timestamp: Date.now(),
  });

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnClose.mockClear();
    mockOnDrag.mockClear();
    mockOnOpenSettings.mockClear();
  });

  describe('rendering', () => {
    it('renders the panel with title', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByText('Browser Agent')).toBeInTheDocument();
    });

    it('renders messages in the chat area', () => {
      const messages: Message[] = [
        createMessage('1', 'user', 'Hello'),
        createMessage('2', 'assistant', 'Hi there!'),
      ];

      render(
        <FullPanel
          messages={messages}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByText('Hello')).toBeInTheDocument();
      expect(screen.getByText('Hi there!')).toBeInTheDocument();
    });

    it('renders empty state when no messages', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByText('How can I help you?')).toBeInTheDocument();
    });

    it('applies position via inline styles', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={{ x: 200, y: 300 }}
          onDrag={mockOnDrag}
        />
      );

      const panel = screen.getByText('Browser Agent').closest('div.full-panel') as HTMLElement | null;
      expect(panel?.style.left).toBe('200px');
      expect(panel?.style.top).toBe('300px');
    });
  });

  describe('state indicator', () => {
    const stateTests: { state: AgentState; expected: string }[] = [
      { state: 'idle', expected: 'Ready' },
      { state: 'thinking', expected: 'Thinking...' },
      { state: 'acting', expected: 'Working...' },
      { state: 'confirming', expected: 'Needs confirmation' },
      { state: 'error', expected: 'Error' },
    ];

    stateTests.forEach(({ state, expected }) => {
      it(`shows "${expected}" for ${state} state`, () => {
        render(
          <FullPanel
            messages={[]}
            state={state}
            onSubmit={mockOnSubmit}
            onClose={mockOnClose}
            onOpenSettings={mockOnOpenSettings}
            position={defaultPosition}
            onDrag={mockOnDrag}
          />
        );

        expect(screen.getByText(expected)).toBeInTheDocument();
      });
    });
  });

  describe('submit interaction', () => {
    it('calls onSubmit with input text', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      const textarea = screen.getByPlaceholderText('Type a message...');
      fireEvent.change(textarea, { target: { value: 'Test message' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(mockOnSubmit).toHaveBeenCalledWith('Test message');
    });

    it('disables input during thinking state', () => {
      render(
        <FullPanel
          messages={[]}
          state="thinking"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      const textarea = screen.getByPlaceholderText('Agent is thinking...');
      expect(textarea).toBeDisabled();
    });

    it('disables input during acting state', () => {
      render(
        <FullPanel
          messages={[]}
          state="acting"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      const textarea = screen.getByPlaceholderText('Type a message...');
      expect(textarea).toBeDisabled();
    });
  });

  describe('settings interaction', () => {
    it('calls onOpenSettings when settings button clicked', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      fireEvent.click(screen.getByLabelText('Open settings'));

      expect(mockOnOpenSettings).toHaveBeenCalledTimes(1);
    });

    it('has accessible settings button', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByLabelText('Open settings')).toBeInTheDocument();
    });
  });

  describe('close interaction', () => {
    it('calls onClose when close button clicked', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      fireEvent.click(screen.getByLabelText('Close panel'));

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('draggable header', () => {
    it('calls onDrag when header is dragged', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      const header = screen.getByText('Browser Agent').closest('div');
      if (header) {
        fireEvent.mouseDown(header, { clientX: 100, clientY: 100, button: 0 });
        fireEvent.mouseMove(window, { clientX: 200, clientY: 200 });
      }

      expect(mockOnDrag).toHaveBeenCalledWith({ x: 200, y: 200 });
    });

    it('has cursor-move class on header', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      // The header is the parent of the title container
      const titleContainer = screen.getByText('Browser Agent').closest('div');
      const header = titleContainer?.parentElement;
      expect(header).toHaveClass('cursor-move');
    });
  });

  describe('accessibility', () => {
    it('has accessible close button', () => {
      render(
        <FullPanel
          messages={[]}
          state="idle"
          onSubmit={mockOnSubmit}
          onClose={mockOnClose}
          onOpenSettings={mockOnOpenSettings}
          position={defaultPosition}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByLabelText('Close panel')).toBeInTheDocument();
    });
  });
});
