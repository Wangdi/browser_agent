import { describe, it, expect, beforeEach } from 'vitest';
import { registerBuiltInTools, summarizeTool, translateTool, extractTool } from '@/background/tools/built-in';
import { globalToolRegistry } from '@/background/tools/registry';

describe('Built-in Tools Registration', () => {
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
});

describe('summarize tool', () => {
  it('summarizes content successfully', async () => {
    const result = await summarizeTool.execute({
      content: 'This is a long piece of content that needs to be summarized.',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'This is a long piece of content that needs to be summarized.',
      maxLength: 100,
      action: 'summarize',
    });
  });

  it('summarizes content with custom maxLength', async () => {
    const result = await summarizeTool.execute({
      content: 'Content to summarize',
      maxLength: 50,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Content to summarize',
      maxLength: 50,
      action: 'summarize',
    });
  });

  it('uses default maxLength of 100 when not provided', async () => {
    const result = await summarizeTool.execute({
      content: 'Some content',
    });

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      maxLength: 100,
    });
  });

  it('returns error for missing content parameter', async () => {
    const result = await summarizeTool.execute({});

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for empty content', async () => {
    const result = await summarizeTool.execute({
      content: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string content (number)', async () => {
    const result = await summarizeTool.execute({
      content: 123,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string content (null)', async () => {
    const result = await summarizeTool.execute({
      content: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string content (undefined)', async () => {
    const result = await summarizeTool.execute({
      content: undefined,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string content (object)', async () => {
    const result = await summarizeTool.execute({
      content: { text: 'some text' },
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string content (array)', async () => {
    const result = await summarizeTool.execute({
      content: ['some', 'text'],
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('has correct tool metadata', () => {
    expect(summarizeTool.name).toBe('summarize');
    expect(summarizeTool.description).toBe('Summarize the provided content into a concise summary');
    expect(summarizeTool.riskLevel).toBe('low');
    expect(summarizeTool.parameters.required).toEqual(['content']);
  });
});

describe('translate tool', () => {
  it('translates content with target language only', async () => {
    const result = await translateTool.execute({
      content: 'Hello world',
      targetLanguage: 'Chinese',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Hello world',
      targetLanguage: 'Chinese',
      sourceLanguage: undefined,
      action: 'translate',
    });
  });

  it('translates content with source language specified', async () => {
    const result = await translateTool.execute({
      content: 'Bonjour le monde',
      targetLanguage: 'English',
      sourceLanguage: 'French',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Bonjour le monde',
      targetLanguage: 'English',
      sourceLanguage: 'French',
      action: 'translate',
    });
  });

  it('returns error for missing content', async () => {
    const result = await translateTool.execute({
      targetLanguage: 'Chinese',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for missing targetLanguage', async () => {
    const result = await translateTool.execute({
      content: 'Hello world',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Target language is required');
  });

  it('returns error for empty content', async () => {
    const result = await translateTool.execute({
      content: '',
      targetLanguage: 'Chinese',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for empty targetLanguage', async () => {
    const result = await translateTool.execute({
      content: 'Hello world',
      targetLanguage: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Target language is required');
  });

  it('returns error for non-string content', async () => {
    const result = await translateTool.execute({
      content: 123,
      targetLanguage: 'Chinese',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string targetLanguage', async () => {
    const result = await translateTool.execute({
      content: 'Hello world',
      targetLanguage: 123,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Target language is required');
  });

  it('returns error for null content', async () => {
    const result = await translateTool.execute({
      content: null,
      targetLanguage: 'Chinese',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for null targetLanguage', async () => {
    const result = await translateTool.execute({
      content: 'Hello world',
      targetLanguage: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Target language is required');
  });

  it('returns error when both content and targetLanguage are missing', async () => {
    const result = await translateTool.execute({});

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('handles undefined sourceLanguage gracefully', async () => {
    const result = await translateTool.execute({
      content: 'Hello',
      targetLanguage: 'Spanish',
      sourceLanguage: undefined,
    });

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      sourceLanguage: undefined,
    });
  });

  it('has correct tool metadata', () => {
    expect(translateTool.name).toBe('translate');
    expect(translateTool.description).toBe('Translate content to a target language');
    expect(translateTool.riskLevel).toBe('low');
    expect(translateTool.parameters.required).toEqual(['content', 'targetLanguage']);
  });
});

describe('extract tool', () => {
  it('extracts data with query successfully', async () => {
    const result = await extractTool.execute({
      content: 'Visit https://example.com for more info',
      query: 'all links',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Visit https://example.com for more info',
      query: 'all links',
      format: 'text',
      action: 'extract',
    });
  });

  it('extracts with json format', async () => {
    const result = await extractTool.execute({
      content: 'Product: Widget, Price: $29.99',
      query: 'prices',
      format: 'json',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Product: Widget, Price: $29.99',
      query: 'prices',
      format: 'json',
      action: 'extract',
    });
  });

  it('extracts with list format', async () => {
    const result = await extractTool.execute({
      content: 'Breaking: Major news today',
      query: 'headlines',
      format: 'list',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      content: 'Breaking: Major news today',
      query: 'headlines',
      format: 'list',
      action: 'extract',
    });
  });

  it('uses default format "text" when not provided', async () => {
    const result = await extractTool.execute({
      content: 'Some content',
      query: 'extract something',
    });

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      format: 'text',
    });
  });

  it('returns error for missing content', async () => {
    const result = await extractTool.execute({
      query: 'all links',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for missing query', async () => {
    const result = await extractTool.execute({
      content: 'Some content',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Query is required');
  });

  it('returns error for empty content', async () => {
    const result = await extractTool.execute({
      content: '',
      query: 'all links',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for empty query', async () => {
    const result = await extractTool.execute({
      content: 'Some content',
      query: '',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Query is required');
  });

  it('returns error for non-string content', async () => {
    const result = await extractTool.execute({
      content: 123,
      query: 'all links',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for non-string query', async () => {
    const result = await extractTool.execute({
      content: 'Some content',
      query: 123,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Query is required');
  });

  it('returns error for null content', async () => {
    const result = await extractTool.execute({
      content: null,
      query: 'all links',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('returns error for null query', async () => {
    const result = await extractTool.execute({
      content: 'Some content',
      query: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Query is required');
  });

  it('returns error when both content and query are missing', async () => {
    const result = await extractTool.execute({});

    expect(result.success).toBe(false);
    expect(result.error).toBe('Content is required and must be a string');
  });

  it('has correct tool metadata', () => {
    expect(extractTool.name).toBe('extract');
    expect(extractTool.description).toBe('Extract structured data from content based on a schema or query');
    expect(extractTool.riskLevel).toBe('low');
    expect(extractTool.parameters.required).toEqual(['content', 'query']);
  });

  it('supports format parameter in schema', () => {
    const formatProperty = extractTool.parameters.properties?.format as { enum?: string[] };
    expect(formatProperty?.enum).toContain('json');
    expect(formatProperty?.enum).toContain('list');
    expect(formatProperty?.enum).toContain('text');
  });
});
