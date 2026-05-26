import { globalToolRegistry } from '../registry';
import { summarizeTool } from './summarize';
import { translateTool } from './translate';
import { extractTool } from './extract';

export { summarizeTool, translateTool, extractTool };

export function registerBuiltInTools(): void {
  globalToolRegistry.register(summarizeTool);
  globalToolRegistry.register(translateTool);
  globalToolRegistry.register(extractTool);
}

export const builtInTools = [summarizeTool, translateTool, extractTool];
