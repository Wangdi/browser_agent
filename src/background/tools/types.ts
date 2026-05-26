import type { JSONSchema7 } from 'json-schema';

export interface Tool {
  name: string;
  description: string;
  parameters: JSONSchema7;
  execute: (params: Record<string, unknown>) => Promise<ToolResult>;
  requiresConfirm?: boolean;
  riskLevel?: 'low' | 'medium' | 'high';
}

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
  requiresFollowUp?: boolean;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: JSONSchema7;
}
