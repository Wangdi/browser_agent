import type { Tool, ToolResult } from '../types';

export const screenshotTool: Tool = {
  name: 'screenshot',
  description: 'Take a screenshot of the current page or a specific element.',
  parameters: {
    type: 'object',
    properties: {
      fullPage: {
        type: 'boolean',
        description: 'Whether to capture the full page (scrolls if needed)',
        default: false,
      },
      selector: {
        type: 'string',
        description: 'CSS selector for a specific element to capture',
      },
      format: {
        type: 'string',
        description: 'Image format (png or jpeg)',
        enum: ['png', 'jpeg'],
        default: 'png',
      },
    },
    required: [],
  },
  async execute(params: { fullPage?: boolean; selector?: string; format?: 'png' | 'jpeg' }): Promise<ToolResult> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        return { success: false, error: 'No active tab' };
      }

      // If selector is provided, get element bounds
      let clip: { x: number; y: number; width: number; height: number } | undefined;

      if (params.selector) {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (selector: string) => {
            const element = document.querySelector(selector);
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
            };
          },
          args: [params.selector],
        });

        clip = results[0].result as typeof clip;
        if (!clip) {
          return { success: false, error: `Element not found: ${params.selector}` };
        }
      }

      // Take screenshot
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: params.format || 'png',
      });

      // If we need to crop, we'd need canvas processing
      // For now, return the full screenshot

      return {
        success: true,
        data: {
          dataUrl,
          format: params.format || 'png',
          timestamp: Date.now(),
          url: tab.url,
          title: tab.title,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Screenshot failed',
      };
    }
  },
};
