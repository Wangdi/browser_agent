import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageBubble } from '@/ui/components/MessageBubble';
import type { Message } from '@/shared/types';

describe('MessageBubble', () => {
  const createMessage = (
    id: string,
    role: 'user' | 'assistant',
    content: string,
    timestamp?: number
  ): Message => ({
    id,
    role,
    content,
    timestamp: timestamp ?? Date.now(),
  });

  describe('user message styling', () => {
    it('renders user message with correct content', () => {
      const message = createMessage('1', 'user', 'Hello, world!');

      render(<MessageBubble message={message} />);

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('applies blue background to user messages', () => {
      const message = createMessage('1', 'user', 'Test');

      render(<MessageBubble message={message} />);

      // The bubble div contains both content and timestamp
      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      expect(bubble).toHaveClass('bg-blue-500');
    });

    it('applies white text to user messages', () => {
      const message = createMessage('1', 'user', 'Test');

      render(<MessageBubble message={message} />);

      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      expect(bubble).toHaveClass('text-white');
    });

    it('right-aligns user messages', () => {
      const message = createMessage('1', 'user', 'Test');

      render(<MessageBubble message={message} />);

      const container = screen.getByText('Test').closest('div.flex');
      expect(container).toHaveClass('justify-end');
    });
  });

  describe('assistant message styling', () => {
    it('renders assistant message with correct content', () => {
      const message = createMessage('1', 'assistant', 'Hi there!');

      render(<MessageBubble message={message} />);

      expect(screen.getByText('Hi there!')).toBeInTheDocument();
    });

    it('applies gray background to assistant messages', () => {
      const message = createMessage('1', 'assistant', 'Test');

      render(<MessageBubble message={message} />);

      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      expect(bubble).toHaveClass('bg-gray-100');
    });

    it('applies dark text to assistant messages', () => {
      const message = createMessage('1', 'assistant', 'Test');

      render(<MessageBubble message={message} />);

      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      expect(bubble).toHaveClass('text-gray-900');
    });

    it('left-aligns assistant messages', () => {
      const message = createMessage('1', 'assistant', 'Test');

      render(<MessageBubble message={message} />);

      const container = screen.getByText('Test').closest('div.flex');
      expect(container).toHaveClass('justify-start');
    });
  });

  describe('timestamp display', () => {
    it('displays timestamp for user message', () => {
      const timestamp = new Date('2024-01-15T10:30:00').getTime();
      const message = createMessage('1', 'user', 'Test', timestamp);

      render(<MessageBubble message={message} />);

      // The timestamp is formatted using toLocaleTimeString()
      const expectedTime = new Date(timestamp).toLocaleTimeString();
      expect(screen.getByText(expectedTime)).toBeInTheDocument();
    });

    it('displays timestamp for assistant message', () => {
      const timestamp = new Date('2024-01-15T14:45:00').getTime();
      const message = createMessage('1', 'assistant', 'Test', timestamp);

      render(<MessageBubble message={message} />);

      const expectedTime = new Date(timestamp).toLocaleTimeString();
      expect(screen.getByText(expectedTime)).toBeInTheDocument();
    });

    it('applies correct timestamp styling for user messages', () => {
      const message = createMessage('1', 'user', 'Test');

      render(<MessageBubble message={message} />);

      // Find the bubble container (parent of content div)
      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      const timestamp = bubble?.querySelector('.text-blue-100');
      expect(timestamp).toBeInTheDocument();
    });

    it('applies correct timestamp styling for assistant messages', () => {
      const message = createMessage('1', 'assistant', 'Test');

      render(<MessageBubble message={message} />);

      // Find the bubble container (parent of content div)
      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      const timestamp = bubble?.querySelector('.text-gray-400');
      expect(timestamp).toBeInTheDocument();
    });
  });

  describe('content handling', () => {
    it('preserves whitespace and line breaks', () => {
      const message = createMessage('1', 'user', 'Line 1\nLine 2\nLine 3');

      render(<MessageBubble message={message} />);

      const content = screen.getByText(/Line 1/);
      expect(content).toBeInTheDocument();
      expect(content).toHaveClass('whitespace-pre-wrap');
    });

    it('handles long content with word break', () => {
      const longWord = 'a'.repeat(100);
      const message = createMessage('1', 'user', longWord);

      render(<MessageBubble message={message} />);

      const content = screen.getByText(longWord);
      expect(content).toHaveClass('break-words');
    });

    it('limits bubble width to 80%', () => {
      const message = createMessage('1', 'user', 'Test');

      render(<MessageBubble message={message} />);

      // The bubble is the parent of the content div
      const contentDiv = screen.getByText('Test');
      const bubble = contentDiv.parentElement;
      expect(bubble).toHaveClass('max-w-[80%]');
    });
  });

  describe('system messages', () => {
    it('renders system messages with assistant-like styling', () => {
      const message: Message = {
        id: '1',
        role: 'system',
        content: 'System notification',
        timestamp: Date.now(),
      };

      render(<MessageBubble message={message} />);

      // System messages should be left-aligned (not user)
      const container = screen.getByText('System notification').closest('div.flex');
      expect(container).toHaveClass('justify-start');
    });
  });
});
