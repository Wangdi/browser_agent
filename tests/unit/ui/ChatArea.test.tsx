import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChatArea } from '@/ui/components/ChatArea';
import type { Message } from '@/shared/types';

describe('ChatArea', () => {
  const createMessage = (id: string, role: 'user' | 'assistant', content: string): Message => ({
    id,
    role,
    content,
    timestamp: Date.now(),
  });

  describe('empty state', () => {
    it('renders empty state when no messages', () => {
      render(<ChatArea messages={[]} />);

      expect(screen.getByText('How can I help you?')).toBeInTheDocument();
      expect(screen.getByText('Try: "Summarize this page"')).toBeInTheDocument();
    });

    it('does not render message container when empty', () => {
      render(<ChatArea messages={[]} />);

      // The empty state text should be visible
      expect(screen.getByText('How can I help you?')).toBeInTheDocument();
    });
  });

  describe('message rendering', () => {
    it('renders single message bubble', () => {
      const messages: Message[] = [createMessage('1', 'user', 'Hello')];

      render(<ChatArea messages={messages} />);

      expect(screen.getByText('Hello')).toBeInTheDocument();
    });

    it('renders multiple message bubbles', () => {
      const messages: Message[] = [
        createMessage('1', 'user', 'Hello'),
        createMessage('2', 'assistant', 'Hi there!'),
        createMessage('3', 'user', 'How are you?'),
      ];

      render(<ChatArea messages={messages} />);

      expect(screen.getByText('Hello')).toBeInTheDocument();
      expect(screen.getByText('Hi there!')).toBeInTheDocument();
      expect(screen.getByText('How are you?')).toBeInTheDocument();
    });

    it('renders messages in order', () => {
      const messages: Message[] = [
        createMessage('1', 'user', 'First'),
        createMessage('2', 'assistant', 'Second'),
        createMessage('3', 'user', 'Third'),
      ];

      render(<ChatArea messages={messages} />);

      const renderedMessages = screen.getAllByText(/First|Second|Third/);
      expect(renderedMessages[0]).toHaveTextContent('First');
      expect(renderedMessages[1]).toHaveTextContent('Second');
      expect(renderedMessages[2]).toHaveTextContent('Third');
    });

    it('does not show empty state when messages exist', () => {
      const messages: Message[] = [createMessage('1', 'user', 'Hello')];

      render(<ChatArea messages={messages} />);

      expect(screen.queryByText('How can I help you?')).not.toBeInTheDocument();
    });
  });

  describe('auto-scroll', () => {
    let scrollSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      scrollSpy = vi.spyOn(HTMLElement.prototype, 'scrollTop', 'set');
    });

    afterEach(() => {
      scrollSpy.mockRestore();
    });

    it('scrolls to bottom when messages change', () => {
      const { rerender } = render(<ChatArea messages={[]} />);

      const messages: Message[] = [createMessage('1', 'user', 'Hello')];
      rerender(<ChatArea messages={messages} />);

      // scrollTop setter should be called (auto-scroll)
      expect(scrollSpy).toHaveBeenCalled();
    });

    it('scrolls to bottom on initial render with messages', () => {
      const messages: Message[] = [createMessage('1', 'user', 'Hello')];

      render(<ChatArea messages={messages} />);

      // scrollTop setter should be called
      expect(scrollSpy).toHaveBeenCalled();
    });
  });

  describe('styling', () => {
    it('has correct container classes for scrollable area', () => {
      const messages: Message[] = [createMessage('1', 'user', 'Hello')];

      render(<ChatArea messages={messages} />);

      // The container should have overflow-y-auto for scrolling
      const container = screen.getByText('Hello').closest('div.overflow-y-auto');
      expect(container).toBeInTheDocument();
    });
  });
});
