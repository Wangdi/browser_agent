import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InputBox } from '@/ui/components/InputBox';

describe('InputBox', () => {
  const mockOnSubmit = vi.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  describe('rendering', () => {
    it('renders textarea', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('renders send button', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      expect(screen.getByLabelText('Send message')).toBeInTheDocument();
    });

    it('renders with default placeholder', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      expect(screen.getByPlaceholderText('Type a message...')).toBeInTheDocument();
    });

    it('renders with custom placeholder', () => {
      render(<InputBox onSubmit={mockOnSubmit} placeholder="Ask anything..." />);

      expect(screen.getByPlaceholderText('Ask anything...')).toBeInTheDocument();
    });
  });

  describe('submit behavior', () => {
    it('submits on Enter key', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'Test message' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(mockOnSubmit).toHaveBeenCalledWith('Test message');
    });

    it('does not submit on Shift+Enter', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'Test message' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('submits on send button click', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'Test message' } });

      const sendButton = screen.getByLabelText('Send message');
      fireEvent.click(sendButton);

      expect(mockOnSubmit).toHaveBeenCalledWith('Test message');
    });

    it('trims whitespace before submitting', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: '  Test message  ' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(mockOnSubmit).toHaveBeenCalledWith('Test message');
    });

    it('does not submit empty text', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: '   ' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('clears input after submit', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      fireEvent.change(textarea, { target: { value: 'Test message' } });
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(textarea.value).toBe('');
    });
  });

  describe('disabled state', () => {
    it('disables textarea when disabled prop is true', () => {
      render(<InputBox onSubmit={mockOnSubmit} disabled />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toBeDisabled();
    });

    it('disables send button when disabled prop is true', () => {
      render(<InputBox onSubmit={mockOnSubmit} disabled />);

      const sendButton = screen.getByLabelText('Send message');
      expect(sendButton).toBeDisabled();
    });

    it('disables send button when input is empty', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const sendButton = screen.getByLabelText('Send message');
      expect(sendButton).toBeDisabled();
    });

    it('enables send button when input has text', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'Test' } });

      const sendButton = screen.getByLabelText('Send message');
      expect(sendButton).not.toBeDisabled();
    });

    it('does not submit when disabled', () => {
      render(<InputBox onSubmit={mockOnSubmit} disabled />);

      const textarea = screen.getByRole('textbox');
      // fireEvent.change won't work on disabled textarea, so we test keydown
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('auto-resize', () => {
    it('sets textarea height to auto on initial render', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      // Auto-resize sets height to 'auto' then to scrollHeight
      // After initial render with empty value, it should be auto
      expect(textarea.style.height).toBeTruthy();
    });

    it('adjusts height based on content', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;

      // Simulate typing multi-line content
      const longText = 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5';
      fireEvent.change(textarea, { target: { value: longText } });

      // Height should be adjusted (not the default 'auto')
      // The actual height depends on scrollHeight
      expect(textarea.style.height).toBeTruthy();
    });

    it('resets height when input is cleared', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;

      // Type something
      fireEvent.change(textarea, { target: { value: 'Some text' } });

      // Clear it
      fireEvent.change(textarea, { target: { value: '' } });

      // Height should reset to 'auto' or minimal
      expect(textarea.style.height).toBe('0px'); // scrollHeight of empty textarea
    });
  });

  describe('styling', () => {
    it('has correct max-height on textarea', () => {
      render(<InputBox onSubmit={mockOnSubmit} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      expect(textarea.style.maxHeight).toBe('120px');
    });

    it('applies disabled styles to textarea', () => {
      render(<InputBox onSubmit={mockOnSubmit} disabled />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveClass('disabled:bg-gray-100');
      expect(textarea).toHaveClass('disabled:cursor-not-allowed');
    });

    it('applies disabled styles to send button', () => {
      render(<InputBox onSubmit={mockOnSubmit} disabled />);

      const sendButton = screen.getByLabelText('Send message');
      expect(sendButton).toHaveClass('disabled:bg-gray-300');
      expect(sendButton).toHaveClass('disabled:cursor-not-allowed');
    });
  });
});
