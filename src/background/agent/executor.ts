import { globalToolRegistry } from '../tools/registry';
import type { ToolResult } from '../tools/types';

export class ToolExecutor {
  async execute(name: string, params: Record<string, unknown>): Promise<ToolResult> {
    try {
      const result = await globalToolRegistry.execute(name, params);
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async executeBatch(
    calls: Array<{ name: string; params: Record<string, unknown> }>
  ): Promise<ToolResult[]> {
    return Promise.all(calls.map((call) => this.execute(call.name, call.params)));
  }
}
