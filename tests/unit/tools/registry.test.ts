import { describe, it, expect, beforeEach } from 'vitest';
import { ToolRegistry } from '@/background/tools/registry';
import type { Tool, ToolResult } from '@/background/tools/types';

describe('ToolRegistry', () => {
  let registry: ToolRegistry;

  const mockTool: Tool = {
    name: 'test_tool',
    description: 'A test tool',
    parameters: {
      type: 'object',
      properties: {
        input: { type: 'string' },
      },
    },
    execute: async (): Promise<ToolResult> => ({ success: true, data: 'test' }),
  };

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  it('registers a tool', () => {
    registry.register(mockTool);
    expect(registry.has('test_tool')).toBe(true);
  });

  it('gets a tool by name', () => {
    registry.register(mockTool);
    const tool = registry.get('test_tool');
    expect(tool?.name).toBe('test_tool');
  });

  it('returns undefined for non-existent tool', () => {
    const tool = registry.get('non_existent');
    expect(tool).toBeUndefined();
  });

  it('lists all tools', () => {
    registry.register(mockTool);
    const tools = registry.list();
    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe('test_tool');
  });

  it('executes a tool', async () => {
    registry.register(mockTool);
    const result = await registry.execute('test_tool', { input: 'hello' });
    expect(result.success).toBe(true);
    expect(result.data).toBe('test');
  });

  it('throws for non-existent tool execution', async () => {
    await expect(registry.execute('non_existent', {})).rejects.toThrow();
  });
});
