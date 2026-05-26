import type { Tool, ToolResult } from '../types';

export const extractTool: Tool = {
  name: 'extract',
  description: 'Extract structured data from content based on a schema or query',
  parameters: {
    type: 'object',
    properties: {
      content: {
        type: 'string',
        description: 'The content to extract data from',
      },
      query: {
        type: 'string',
        description: 'What to extract (e.g., "all links", "prices", "headlines")',
      },
      format: {
        type: 'string',
        enum: ['json', 'list', 'text'],
        description: 'Output format',
      },
    },
    required: ['content', 'query'],
  },
  riskLevel: 'low',
  execute: async (params): Promise<ToolResult> => {
    const { content, query, format = 'text' } = params as {
      content: string;
      query: string;
      format?: 'json' | 'list' | 'text';
    };

    if (!content || typeof content !== 'string') {
      return {
        success: false,
        error: 'Content is required and must be a string',
      };
    }

    if (!query || typeof query !== 'string') {
      return {
        success: false,
        error: 'Query is required',
      };
    }

    // Placeholder - actual extraction will be done by LLM
    return {
      success: true,
      data: {
        content,
        query,
        format,
        action: 'extract',
      },
    };
  },
};
