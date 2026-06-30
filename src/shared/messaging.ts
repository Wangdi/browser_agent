// Message types enum
export enum MessageType {
  // User -> Background
  USER_INPUT = 'USER_INPUT',
  GET_PAGE_CONTEXT = 'GET_PAGE_CONTEXT',

  // Background -> UI
  AGENT_RESPONSE = 'AGENT_RESPONSE',
  AGENT_STATE_CHANGE = 'AGENT_STATE_CHANGE',
  TOOL_CALL = 'TOOL_CALL',

  // Content -> Background
  PAGE_CONTEXT = 'PAGE_CONTEXT',

  // Background -> Content
  EXECUTE_ACTION = 'EXECUTE_ACTION',
  HIGHLIGHT_ELEMENT = 'HIGHLIGHT_ELEMENT',
}

// Base message structure
export interface BaseMessage<T = unknown> {
  id: string;
  type: MessageType;
  payload: T;
  timestamp: number;
}

// Message payloads
export interface UserInputPayload {
  text: string;
  conversationId?: string;
}

export interface AgentResponsePayload {
  content: string;
  conversationId: string;
  messageId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  done: boolean;
}

export interface AgentStatePayload {
  state: 'idle' | 'thinking' | 'acting' | 'confirming' | 'error';
}

export interface PageContextPayload {
  url: string;
  title: string;
  content: string;
  selection?: string;
}

// Create message factory
export function createMessage<T>(
  type: MessageType,
  payload: T
): BaseMessage<T> {
  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    payload,
    timestamp: Date.now(),
  };
}

// Type guards
export function isAgentResponse(
  msg: BaseMessage
): msg is BaseMessage<AgentResponsePayload> {
  return msg.type === MessageType.AGENT_RESPONSE;
}

export function isUserInput(
  msg: BaseMessage
): msg is BaseMessage<UserInputPayload> {
  return msg.type === MessageType.USER_INPUT;
}

export function isPageContext(
  msg: BaseMessage
): msg is BaseMessage<PageContextPayload> {
  return msg.type === MessageType.PAGE_CONTEXT;
}
