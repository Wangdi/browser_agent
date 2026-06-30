import type { Tool, ToolResult } from '../types';

export const clickTool: Tool = {
  name: 'click',
  description: 'Click on an element on the page using a CSS selector or XPath.',
  parameters: {
    type: 'object',
    properties: {
      selector: {
        type: 'string',
        description: 'CSS selector for the element to click',
      },
      xpath: {
        type: 'string',
        description: 'XPath for the element to click (alternative to selector)',
      },
      waitFor: {
        type: 'number',
        description: 'Time to wait after clicking (milliseconds)',
        default: 500,
      },
    },
    required: [],
  },
  async execute(params: { selector?: string; xpath?: string; waitFor?: number }): Promise<ToolResult> {
    try {
      if (!params.selector && !params.xpath) {
        return { success: false, error: 'Either selector or xpath is required' };
      }

      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        return { success: false, error: 'No active tab' };
      }

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (selector: string | null, xpath: string | null, _waitFor: number) => {
          let element: Element | null = null;

          if (selector) {
            element = document.querySelector(selector);
          } else if (xpath) {
            const result = document.evaluate(
              xpath,
              document,
              null,
              XPathResult.FIRST_ORDERED_NODE_TYPE,
              null
            );
            element = result.singleNodeValue as Element;
          }

          if (!element) {
            return { success: false, error: 'Element not found' };
          }

          // Simulate click
          const mouseEvent = new MouseEvent('click', {
            view: window,
            bubbles: true,
            cancelable: true,
          });
          element.dispatchEvent(mouseEvent);

          // Also trigger focus for interactive elements
          if (element instanceof HTMLElement) {
            element.focus();
          }

          return {
            success: true,
            tagName: element.tagName,
            id: element.id,
            className: element.className,
          };
        },
        args: [params.selector || null, params.xpath || null, params.waitFor || 500],
      });

      const result = results[0].result as { success: boolean; error?: string; [key: string]: unknown };

      if (!result.success) {
        return { success: false, error: result.error || 'Click failed' };
      }

      // Wait for potential page changes
      await new Promise((resolve) => setTimeout(resolve, params.waitFor || 500));

      return {
        success: true,
        data: {
          clicked: result,
          url: tab.url,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Click failed',
      };
    }
  },
};
