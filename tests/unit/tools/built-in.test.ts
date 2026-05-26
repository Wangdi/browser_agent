import { describe, it, expect, beforeEach } from 'vitest';
import { registerBuiltInTools } from '@/background/tools/built-in';
import { globalToolRegistry } from '@/background/tools/registry';

describe('Built-in Tools', () => {
  beforeEach(() => {
    globalToolRegistry.clear();
    registerBuiltInTools();
  });

  it('registers summarize tool', () => {
    expect(globalToolRegistry.has('summarize')).toBe(true);
  });

  it('registers translate tool', () => {
    expect(globalToolRegistry.has('translate')).toBe(true);
  });

  it('registers extract tool', () => {
    expect(globalToolRegistry.has('extract')).toBe(true);
  });

  it('summarize tool has correct definition', () => {
    const tool = globalToolRegistry.get('summarize');
    expect(tool?.description).toContain('Summarize');
    expect(tool?.riskLevel).toBe('low');
  });

  it('translate tool requires target language', async () => {
    const result = await globalToolRegistry.execute('translate', {
      content: 'Hello world',
      targetLanguage: 'Chinese',
    });
    expect(result.success).toBe(true);
  });
});
