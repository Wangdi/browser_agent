import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SettingsPanel } from '@/ui/components/SettingsPanel';
import type { LLMConfig } from '@/shared/types';

// Mock chrome.storage.local
const mockStorage: Record<string, unknown> = {};

global.chrome = {
  storage: {
    local: {
      get: vi.fn((key: string, callback: (result: Record<string, unknown>) => void) => {
        callback({ [key]: mockStorage[key] });
      }),
      set: vi.fn((data: Record<string, unknown>, callback?: () => void) => {
        Object.assign(mockStorage, data);
        callback?.();
      }),
    },
  },
} as unknown as typeof chrome;

describe('SettingsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders the settings panel with title', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      expect(screen.getByText('Settings')).toBeInTheDocument();
    });

    it('renders provider select with all options', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      expect(screen.getByText('OpenAI')).toBeInTheDocument();
      expect(screen.getByText('Anthropic')).toBeInTheDocument();
      expect(screen.getByText('Google AI')).toBeInTheDocument();
      expect(screen.getByText('Custom (Ollama, LM Studio, etc.)')).toBeInTheDocument();
    });

    it('renders API key input as password type', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      const apiKeyInput = screen.getByPlaceholderText('Enter your API key');
      expect(apiKeyInput).toHaveAttribute('type', 'password');
    });

    it('renders model input', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      expect(screen.getByPlaceholderText('e.g. gpt-4o-mini')).toBeInTheDocument();
    });

    it('renders Save and Cancel buttons', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      expect(screen.getByText('Save')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
  });

  describe('loading existing config', () => {
    it('loads stored config on mount', async () => {
      const storedConfig: LLMConfig = {
        provider: 'anthropic',
        apiKey: 'stored-key',
        model: 'claude-3-opus',
      };
      mockStorage['llmConfig'] = storedConfig;

      render(<SettingsPanel onClose={vi.fn()} />);

      await waitFor(() => {
        const apiKeyInput = screen.getByPlaceholderText('Enter your API key') as HTMLInputElement;
        expect(apiKeyInput.value).toBe('stored-key');
      });
    });
  });

  describe('provider change', () => {
    it('updates model default when provider changes', () => {
      render(<SettingsPanel onClose={vi.fn()} />);

      const select = screen.getByDisplayValue('OpenAI');
      fireEvent.change(select, { target: { value: 'anthropic' } });

      const modelInput = screen.getByPlaceholderText('e.g. gpt-4o-mini') as HTMLInputElement;
      expect(modelInput.value).toBe('claude-3-5-sonnet-20241022');
    });

    it('shows custom endpoint field when provider is custom', () => {
      render(<SettingsPanel onClose={vi.fn()} />);

      const select = screen.getByDisplayValue('OpenAI');
      fireEvent.change(select, { target: { value: 'custom' } });

      expect(screen.getByPlaceholderText('http://localhost:11434/v1/chat/completions')).toBeInTheDocument();
    });

    it('hides custom endpoint field when provider is not custom', () => {
      render(<SettingsPanel onClose={vi.fn()} />);

      expect(screen.queryByPlaceholderText('http://localhost:11434/v1/chat/completions')).not.toBeInTheDocument();
    });
  });

  describe('save interaction', () => {
    it('saves config to chrome.storage on Save click', async () => {
      const onClose = vi.fn();
      render(<SettingsPanel onClose={onClose} />);

      const apiKeyInput = screen.getByPlaceholderText('Enter your API key');
      fireEvent.change(apiKeyInput, { target: { value: 'my-api-key' } });

      fireEvent.click(screen.getByText('Save'));

      expect(global.chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          llmConfig: expect.objectContaining({
            apiKey: 'my-api-key',
          }),
        })
      );
    });

    it('shows saved confirmation message after save', async () => {
      render(<SettingsPanel onClose={vi.fn()} />);

      fireEvent.click(screen.getByText('Save'));

      expect(screen.getByText('Settings saved. The agent will use the new configuration.')).toBeInTheDocument();
    });
  });

  describe('cancel interaction', () => {
    it('calls onClose when Cancel clicked', () => {
      const onClose = vi.fn();
      render(<SettingsPanel onClose={onClose} />);

      fireEvent.click(screen.getByText('Cancel'));

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('has accessible close button', () => {
      render(<SettingsPanel onClose={vi.fn()} />);
      expect(screen.getByLabelText('Close settings')).toBeInTheDocument();
    });
  });
});
