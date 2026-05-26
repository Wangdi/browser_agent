import { describe, it, expect, beforeEach } from 'vitest';
import { PageExtractor } from '@/content/dom/extractor';

describe('PageExtractor', () => {
  let extractor: PageExtractor;

  beforeEach(() => {
    extractor = new PageExtractor();
    document.body.innerHTML = '';
    document.head.innerHTML = '';
  });

  describe('extractContent', () => {
    it('extracts page content', () => {
      document.body.innerHTML = `
        <main>
          <h1>Title</h1>
          <p>Content paragraph</p>
        </main>
      `;

      const content = extractor.extractContent();

      expect(content).toContain('Title');
      expect(content).toContain('Content paragraph');
    });

    it('prioritizes main content areas', () => {
      document.body.innerHTML = `
        <nav>Navigation</nav>
        <main>Main content</main>
        <footer>Footer</footer>
      `;

      const content = extractor.extractContent();

      expect(content).toContain('Main content');
    });

    it('falls back to body when no main content area exists', () => {
      document.body.innerHTML = `
        <div>Simple content</div>
      `;

      const content = extractor.extractContent();

      expect(content).toContain('Simple content');
    });
  });

  describe('extractMetadata', () => {
    it('extracts page metadata', () => {
      document.title = 'Test Page';
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Test description';
      document.head.appendChild(meta);

      const metadata = extractor.extractMetadata();

      expect(metadata.title).toBe('Test Page');
      expect(metadata.url).toBe(window.location.href);
      expect(metadata.description).toBe('Test description');
    });

    it('handles missing description', () => {
      document.title = 'No Description';

      const metadata = extractor.extractMetadata();

      expect(metadata.title).toBe('No Description');
      expect(metadata.description).toBeUndefined();
    });

    it('extracts favicon when present', () => {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = '/favicon.ico';
      document.head.appendChild(link);

      const metadata = extractor.extractMetadata();

      expect(metadata.favicon).toBe('/favicon.ico');
    });
  });

  describe('extractSelection', () => {
    it('extracts selected text', () => {
      document.body.innerHTML = '<p id="selectable">Selected text here</p>';

      // Mock selection
      const range = document.createRange();
      const node = document.getElementById('selectable');
      if (node) {
        range.selectNodeContents(node);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);

        const selected = extractor.extractSelection();
        expect(selected).toContain('Selected text here');

        // Cleanup
        selection?.removeAllRanges();
      }
    });

    it('returns undefined when no selection', () => {
      const selection = window.getSelection();
      selection?.removeAllRanges();

      const selected = extractor.extractSelection();

      expect(selected).toBeUndefined();
    });
  });

  describe('extractFull', () => {
    it('returns complete page content', () => {
      document.title = 'Full Page';
      document.body.innerHTML = '<main>Full content</main>';

      const full = extractor.extractFull();

      expect(full.metadata.title).toBe('Full Page');
      expect(full.text).toContain('Full content');
      expect(full.html).toBeDefined();
    });
  });
});
