import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MiniPanel } from '@/ui/components/MiniPanel';

describe('MiniPanel', () => {
  const mockOnExpand = vi.fn();
  const mockOnQuickAction = vi.fn();

  beforeEach(() => {
    mockOnExpand.mockClear();
    mockOnQuickAction.mockClear();
  });

  describe('rendering', () => {
    it('renders the panel with correct title', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      expect(screen.getByText('Browser Agent')).toBeInTheDocument();
    });

    it('renders quick action buttons', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      expect(screen.getByText('Summarize')).toBeInTheDocument();
      expect(screen.getByText('Translate')).toBeInTheDocument();
    });

    it('renders expand button with correct aria-label', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      expect(screen.getByLabelText('Expand panel')).toBeInTheDocument();
    });
  });

  describe('quick action interactions', () => {
    it('calls onQuickAction with "summarize" when Summarize clicked', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      fireEvent.click(screen.getByText('Summarize'));

      expect(mockOnQuickAction).toHaveBeenCalledTimes(1);
      expect(mockOnQuickAction).toHaveBeenCalledWith('summarize');
    });

    it('calls onQuickAction with "translate" when Translate clicked', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      fireEvent.click(screen.getByText('Translate'));

      expect(mockOnQuickAction).toHaveBeenCalledTimes(1);
      expect(mockOnQuickAction).toHaveBeenCalledWith('translate');
    });

    it('does not call onQuickAction when panel container clicked', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      const panel = screen.getByText('Browser Agent').closest('div');
      if (panel) {
        fireEvent.click(panel);
      }

      expect(mockOnQuickAction).not.toHaveBeenCalled();
    });
  });

  describe('expand interaction', () => {
    it('calls onExpand when expand button clicked', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      fireEvent.click(screen.getByLabelText('Expand panel'));

      expect(mockOnExpand).toHaveBeenCalledTimes(1);
    });
  });

  describe('styling', () => {
    it('has correct container classes', () => {
      render(
        <MiniPanel onExpand={mockOnExpand} onQuickAction={mockOnQuickAction} />
      );

      const panel = screen.getByText('Browser Agent').closest('div.agent-panel');
      expect(panel).toHaveClass('mini-panel');
    });
  });
});
