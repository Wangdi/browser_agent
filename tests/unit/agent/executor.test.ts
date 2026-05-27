import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ToolExecutor } from '@/background/agent/executor';
import { globalToolRegistry } from '@/background/tools/registry';
import type { Tool } from '@/background/tools/types';

describe('ToolExecutor', () => {
  let executor: ToolExecutor;

  beforeEach(() => {
    globalToolRegistry.clear();
    executor = new ToolExecutor();
  });

  afterEach(() => {
    globalToolRegistry.clear();
  });

  describe('execute()', () => {
    it('executes a registered tool successfully', async () => {
      const mockTool: Tool = {
        name: 'test_tool',
        description: 'A test tool',
        parameters: { type: 'object' },
        execute: async () => ({ success: true, data: 'result' }),
      };
      globalToolRegistry.register(mockTool);

      const result = await executor.execute('test_tool', { arg: 'value' });

      expect(result.success).toBe(true);
      expect(result.data).toBe('result');
    });

    it('returns error result when tool is not found in registry', async () => {
      const result = await executor.execute('non_existent_tool', {});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Tool "non_existent_tool" not found');
    });

    it('returns error result when tool execution throws', async () => {
      const mockTool: Tool = {
        name: 'failing_tool',
        description: 'A tool that fails',
        parameters: { type: 'object' },
        execute: async () => {
          throw new Error('Tool execution failed');
        },
      };
      globalToolRegistry.register(mockTool);

      const result = await executor.execute('failing_tool', {});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Tool execution failed');
    });

    it('returns generic error when thrown value is not an Error', async () => {
      const mockTool: Tool = {
        name: 'string_throw_tool',
        description: 'A tool that throws a string',
        parameters: { type: 'object' },
        execute: async () => {
          throw 'Something went wrong';
        },
      };
      globalToolRegistry.register(mockTool);

      const result = await executor.execute('string_throw_tool', {});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown error');
    });

    it('passes parameters to the tool execute function', async () => {
      let receivedParams: Record<string, unknown> | null = null;
      const mockTool: Tool = {
        name: 'param_tool',
        description: 'A tool that captures params',
        parameters: { type: 'object' },
        execute: async (params) => {
          receivedParams = params;
          return { success: true, data: params };
        },
      };
      globalToolRegistry.register(mockTool);

      const params = { foo: 'bar', num: 42, nested: { a: 1 } };
      const result = await executor.execute('param_tool', params);

      expect(result.success).toBe(true);
      expect(receivedParams).toEqual(params);
    });

    it('returns ToolResult with all optional fields', async () => {
      const mockTool: Tool = {
        name: 'followup_tool',
        description: 'A tool with follow-up',
        parameters: { type: 'object' },
        execute: async () => ({
          success: true,
          data: { id: 1 },
          requiresFollowUp: true,
        }),
      };
      globalToolRegistry.register(mockTool);

      const result = await executor.execute('followup_tool', {});

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ id: 1 });
      expect(result.requiresFollowUp).toBe(true);
    });
  });

  describe('executeBatch()', () => {
    it('executes multiple tools in parallel successfully', async () => {
      const tool1: Tool = {
        name: 'tool_one',
        description: 'First tool',
        parameters: { type: 'object' },
        execute: async () => ({ success: true, data: 'one' }),
      };
      const tool2: Tool = {
        name: 'tool_two',
        description: 'Second tool',
        parameters: { type: 'object' },
        execute: async () => ({ success: true, data: 'two' }),
      };
      globalToolRegistry.register(tool1);
      globalToolRegistry.register(tool2);

      const results = await executor.executeBatch([
        { name: 'tool_one', params: {} },
        { name: 'tool_two', params: {} },
      ]);

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({ success: true, data: 'one' });
      expect(results[1]).toEqual({ success: true, data: 'two' });
    });

    it('handles mixed results when some tools succeed and some fail', async () => {
      const successTool: Tool = {
        name: 'success_tool',
        description: 'Success tool',
        parameters: { type: 'object' },
        execute: async () => ({ success: true, data: 'ok' }),
      };
      const failTool: Tool = {
        name: 'fail_tool',
        description: 'Fail tool',
        parameters: { type: 'object' },
        execute: async () => ({ success: false, error: 'failed' }),
      };
      globalToolRegistry.register(successTool);
      globalToolRegistry.register(failTool);

      const results = await executor.executeBatch([
        { name: 'success_tool', params: {} },
        { name: 'fail_tool', params: {} },
        { name: 'non_existent', params: {} },
      ]);

      expect(results).toHaveLength(3);
      expect(results[0].success).toBe(true);
      expect(results[0].data).toBe('ok');
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('failed');
      expect(results[2].success).toBe(false);
      expect(results[2].error).toBe('Tool "non_existent" not found');
    });

    it('handles all tools failing', async () => {
      const failTool: Tool = {
        name: 'all_fail',
        description: 'Always fails',
        parameters: { type: 'object' },
        execute: async () => {
          throw new Error('Always fails');
        },
      };
      globalToolRegistry.register(failTool);

      const results = await executor.executeBatch([
        { name: 'all_fail', params: {} },
        { name: 'missing', params: {} },
      ]);

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(false);
      expect(results[0].error).toBe('Always fails');
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('Tool "missing" not found');
    });

    it('returns empty array when given empty input', async () => {
      const results = await executor.executeBatch([]);

      expect(results).toEqual([]);
    });

    it('executes tools with different parameters', async () => {
      const tool: Tool = {
        name: 'echo_tool',
        description: 'Echo params',
        parameters: { type: 'object' },
        execute: async (params) => ({ success: true, data: params }),
      };
      globalToolRegistry.register(tool);

      const results = await executor.executeBatch([
        { name: 'echo_tool', params: { a: 1 } },
        { name: 'echo_tool', params: { b: 2 } },
      ]);

      expect(results).toHaveLength(2);
      expect(results[0].data).toEqual({ a: 1 });
      expect(results[1].data).toEqual({ b: 2 });
    });
  });
});
