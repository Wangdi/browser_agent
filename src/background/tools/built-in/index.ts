import { globalToolRegistry } from '../registry';
import { summarizeTool } from './summarize';
import { translateTool } from './translate';
import { extractTool } from './extract';
import { searchTool } from './search';
import { screenshotTool } from './screenshot';
import { clickTool } from './click';

export { summarizeTool, translateTool, extractTool, searchTool, screenshotTool, clickTool };

export function registerBuiltInTools(): void {
  globalToolRegistry.register(summarizeTool);
  globalToolRegistry.register(translateTool);
  globalToolRegistry.register(extractTool);
  globalToolRegistry.register(searchTool);
  globalToolRegistry.register(screenshotTool);
  globalToolRegistry.register(clickTool);
}

export const builtInTools = [
  summarizeTool,
  translateTool,
  extractTool,
  searchTool,
  screenshotTool,
  clickTool,
];
