import { describe, it, expect } from 'vitest';
import { STORAGE_KEYS, DEFAULTS, UI } from '@/shared/constants';

describe('constants', () => {
  describe('STORAGE_KEYS', () => {
    it('has LLM_CONFIG key', () => {
      expect(STORAGE_KEYS.LLM_CONFIG).toBe('llmConfig');
    });

    it('has UI_CONFIG key', () => {
      expect(STORAGE_KEYS.UI_CONFIG).toBe('uiConfig');
    });

    it('has CONVERSATIONS key', () => {
      expect(STORAGE_KEYS.CONVERSATIONS).toBe('conversations');
    });

    it('has CURRENT_CONVERSATION key', () => {
      expect(STORAGE_KEYS.CURRENT_CONVERSATION).toBe('currentConversation');
    });

    it('is readonly', () => {
      // TypeScript will enforce readonly at compile time
      // This test ensures the object structure is correct
      const keys = Object.keys(STORAGE_KEYS);
      expect(keys).toHaveLength(4);
    });
  });

  describe('DEFAULTS', () => {
    it('has default LLM model', () => {
      expect(DEFAULTS.LLM_MODEL).toBe('gpt-4o-mini');
    });

    it('has max tokens', () => {
      expect(DEFAULTS.MAX_TOKENS).toBe(4096);
    });

    it('has temperature', () => {
      expect(DEFAULTS.TEMPERATURE).toBe(0.7);
    });
  });

  describe('UI', () => {
    it('has orb size', () => {
      expect(UI.ORB_SIZE).toBe(48);
    });

    it('has mini panel width', () => {
      expect(UI.MINI_PANEL_WIDTH).toBe(320);
    });

    it('has full panel width', () => {
      expect(UI.FULL_PANEL_WIDTH).toBe(400);
    });

    it('has full panel height', () => {
      expect(UI.FULL_PANEL_HEIGHT).toBe(600);
    });
  });
});
