import type { Tool, ToolResult } from '../types';

export const searchTool: Tool = {
  name: 'search',
  description: 'Search for text on the current page. Returns matching elements with their context.',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'The text to search for on the page',
      },
      caseSensitive: {
        type: 'boolean',
        description: 'Whether to perform case-sensitive search',
        default: false,
      },
      maxResults: {
        type: 'number',
        description: 'Maximum number of results to return',
        default: 10,
      },
    },
    required: ['query'],
  },
  async execute(params: { query: string; caseSensitive?: boolean; maxResults?: number }): Promise<ToolResult> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        return { success: false, error: 'No active tab' };
      }

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (query: string, caseSensitive: boolean, maxResults: number) => {
          const matches: Array<{
            text: string;
            tagName: string;
            xpath: string;
            context: string;
          }> = [];

          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null
          );

          let node;
          while ((node = walker.nextNode()) && matches.length < maxResults) {
            const text = node.textContent || '';
            const searchText = caseSensitive ? text : text.toLowerCase();
            const searchQuery = caseSensitive ? query : query.toLowerCase();

            if (searchText.includes(searchQuery)) {
              const element = node.parentElement;
              if (element) {
                // Get XPath
                const getPath = (el: Element): string => {
                  if (el.id) return `//*[@id="${el.id}"]`;
                  const parts: string[] = [];
                  let current: Element | null = el;
                  while (current && current.nodeType === Node.ELEMENT_NODE) {
                    let index = 1;
                    let sibling = current.previousSibling;
                    while (sibling) {
                      if (sibling.nodeType === Node.ELEMENT_NODE && (sibling as Element).tagName === current.tagName) {
                        index++;
                      }
                      sibling = sibling.previousSibling;
                    }
                    parts.unshift(`${current.tagName.toLowerCase()}[${index}]`);
                    current = current.parentElement;
                  }
                  return '/' + parts.join('/');
                };

                // Get context (surrounding text)
                const contextStart = Math.max(0, searchText.indexOf(searchQuery) - 50);
                const contextEnd = Math.min(searchText.length, searchText.indexOf(searchQuery) + query.length + 50);

                matches.push({
                  text: text.slice(contextStart, contextEnd),
                  tagName: element.tagName.toLowerCase(),
                  xpath: getPath(element),
                  context: element.innerText.slice(0, 200),
                });
              }
            }
          }

          return matches;
        },
        args: [params.query, params.caseSensitive || false, params.maxResults || 10],
      });

      return {
        success: true,
        data: {
          query: params.query,
          matches: results[0].result,
          count: (results[0].result as unknown[]).length,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Search failed',
      };
    }
  },
};
