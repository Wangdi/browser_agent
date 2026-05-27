import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FloatingOrb } from '@/ui/components/FloatingOrb';
import type { AgentState } from '@/shared/types';

describe('FloatingOrb', () => {
  const mockOnClick = vi.fn();
  const mockOnDrag = vi.fn();
  const defaultPosition = { x: 100, y: 100 };

  beforeEach(() => {
    mockOnClick.mockClear();
    mockOnDrag.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('state classes', () => {
    const states: AgentState[] = ['idle', 'thinking', 'acting', 'confirming', 'error'];

    states.forEach((state) => {
      it(`renders with correct state class for ${state}`, () => {
        render(
          <FloatingOrb
            state={state}
            position={defaultPosition}
            onClick={mockOnClick}
            onDrag={mockOnDrag}
          />
        );

        const orb = screen.getByRole('button');
        expect(orb).toHaveClass('orb');
        expect(orb).toHaveClass(`orb-${state}`);
      });
    });
  });

  describe('click behavior', () => {
    it('calls onClick when clicked without dragging', () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');
      fireEvent.click(orb);

      expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    it('allows click after drag operation completes', async () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');

      // Simulate drag start
      fireEvent.mouseDown(orb, { clientX: 100, clientY: 100, button: 0 });

      // Simulate drag movement
      fireEvent.mouseMove(window, { clientX: 150, clientY: 150 });

      // Simulate drag end
      fireEvent.mouseUp(window);

      // Wait for React state update to complete
      await new Promise(resolve => setTimeout(resolve, 0));

      // Click after drag ends should work
      fireEvent.click(orb);

      expect(mockOnClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('drag behavior', () => {
    it('calls onDrag with updated position during drag', () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');

      // Start drag
      fireEvent.mouseDown(orb, { clientX: 100, clientY: 100, button: 0 });

      // Move mouse
      fireEvent.mouseMove(window, { clientX: 200, clientY: 200 });

      expect(mockOnDrag).toHaveBeenCalledWith({ x: 200, y: 200 });
    });

    it('ignores non-left mouse button clicks', () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');

      // Right click should not start drag
      fireEvent.mouseDown(orb, { clientX: 100, clientY: 100, button: 2 });
      fireEvent.mouseMove(window, { clientX: 200, clientY: 200 });

      expect(mockOnDrag).not.toHaveBeenCalled();
    });

    it('shows grabbing cursor during drag', () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');
      expect(orb.style.cursor).toBe('grab');

      // Start drag
      fireEvent.mouseDown(orb, { clientX: 100, clientY: 100, button: 0 });

      expect(orb.style.cursor).toBe('grabbing');
    });
  });

  describe('accessibility', () => {
    it('has correct aria-label with state', () => {
      render(
        <FloatingOrb
          state="thinking"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');
      expect(orb).toHaveAttribute('aria-label', 'Browser Agent - thinking');
    });

    it('has role="button"', () => {
      render(
        <FloatingOrb
          state="idle"
          position={defaultPosition}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });

  describe('positioning', () => {
    it('applies position via inline styles', () => {
      const position = { x: 250, y: 350 };
      render(
        <FloatingOrb
          state="idle"
          position={position}
          onClick={mockOnClick}
          onDrag={mockOnDrag}
        />
      );

      const orb = screen.getByRole('button');
      expect(orb.style.left).toBe('250px');
      expect(orb.style.top).toBe('350px');
    });
  });
});
