import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateId,
  truncateText,
  extractTextFromHtml,
  debounce,
  safeJsonParse
} from '@/shared/utils';

describe('utils', () => {
  describe('generateId', () => {
    it('generates a unique ID', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
    });

    it('generates ID with timestamp prefix', () => {
      const before = Date.now();
      const id = generateId();
      const after = Date.now();
      const timestamp = parseInt(id.split('-')[0]);
      expect(timestamp).toBeGreaterThanOrEqual(before);
      expect(timestamp).toBeLessThanOrEqual(after);
    });
  });

  describe('truncateText', () => {
    it('returns text unchanged if under max length', () => {
      const text = 'Hello world';
      expect(truncateText(text, 20)).toBe(text);
    });

    it('truncates text and adds ellipsis if over max length', () => {
      const text = 'Hello world this is a long text';
      // maxLength 15 means we keep 12 chars (15-3) + '...'
      expect(truncateText(text, 15)).toBe('Hello world ...');
    });

    it('handles exact length', () => {
      const text = 'Hello world';
      expect(truncateText(text, 11)).toBe(text);
    });

    it('handles empty string', () => {
      expect(truncateText('', 10)).toBe('');
    });
  });

  describe('extractTextFromHtml', () => {
    it('extracts text from simple HTML', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      expect(extractTextFromHtml(html)).toBe('Hello world');
    });

    it('returns empty string for empty HTML', () => {
      expect(extractTextFromHtml('')).toBe('');
    });

    it('extracts text from complex HTML', () => {
      const html = '<div><h1>Title</h1><p>Paragraph</p></div>';
      const result = extractTextFromHtml(html);
      expect(result).toContain('Title');
      expect(result).toContain('Paragraph');
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('delays function execution', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('cancels previous call on rapid invocation', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      debouncedFn();
      debouncedFn();

      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('passes arguments to the debounced function', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn('arg1', 'arg2');

      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });

  describe('safeJsonParse', () => {
    it('parses valid JSON', () => {
      const result = safeJsonParse('{"key": "value"}', {});
      expect(result).toEqual({ key: 'value' });
    });

    it('returns fallback for invalid JSON', () => {
      const fallback = { default: true };
      const result = safeJsonParse('invalid json', fallback);
      expect(result).toBe(fallback);
    });

    it('returns fallback for empty string', () => {
      const fallback: unknown[] = [];
      const result = safeJsonParse('', fallback);
      expect(result).toBe(fallback);
    });

    it('parses arrays', () => {
      const result = safeJsonParse('[1, 2, 3]', []);
      expect(result).toEqual([1, 2, 3]);
    });
  });
});
