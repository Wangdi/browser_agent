export interface PageMetadata {
  url: string;
  title: string;
  description?: string;
  favicon?: string;
}

export interface PageContent {
  metadata: PageMetadata;
  text: string;
  html: string;
  selection?: string;
}

export class PageExtractor {
  extractContent(): string {
    // Try to get main content
    const mainSelectors = [
      'main',
      'article',
      '[role="main"]',
      '.content',
      '#content',
      'body',
    ];

    for (const selector of mainSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return this.cleanText(element.textContent || '');
      }
    }

    return '';
  }

  extractMetadata(): PageMetadata {
    const metadata: PageMetadata = {
      url: window.location.href,
      title: document.title,
    };

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      metadata.description = description.getAttribute('content') || undefined;
    }

    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      metadata.favicon = favicon.getAttribute('href') || undefined;
    }

    return metadata;
  }

  extractSelection(): string | undefined {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      return undefined;
    }
    return selection.toString().trim() || undefined;
  }

  extractFull(): PageContent {
    return {
      metadata: this.extractMetadata(),
      text: this.extractContent(),
      html: document.documentElement.outerHTML,
      selection: this.extractSelection(),
    };
  }

  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
  }
}
