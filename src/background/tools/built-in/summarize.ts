import type { Tool, ToolResult } from '../types';

export const summarizeTool: Tool = {
  name: 'summarize',
  description: 'Summarize the provided content into a concise summary',
  parameters: {
    type: 'object',
    properties: {
      content: {
        type: 'string',
        description: 'The content to summarize',
      },
      maxLength: {
        type: 'number',
        description: 'Maximum length of summary in words',
      },
    },
    required: ['content'],
  },
  riskLevel: 'low',
  execute: async (params): Promise<ToolResult> => {
    const { content, maxLength = 100 } = params as { content: string; maxLength?: number };

    if (!content || typeof content !== 'string') {
      return {
        success: false,
        error: 'Content is required and must be a string',
      };
    }

    // This is a placeholder - actual summarization will be done by LLM
    // The tool just validates and passes content to agent
    return {
      success: true,
      data: {
        content,
        maxLength,
        action: 'summarize',
      },
    };
  },
};
