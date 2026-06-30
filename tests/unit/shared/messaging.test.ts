import { describe, it, expect } from 'vitest';
import { createMessage, isAgentResponse, isUserInput, isPageContext, MessageType } from '@/shared/messaging';

describe('messaging', () => {
  describe('createMessage', () => {
    it('creates a user input message', () => {
      const msg = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      expect(msg.type).toBe(MessageType.USER_INPUT);
      expect(msg.payload.text).toBe('Hello');
      expect(msg.id).toBeDefined();
      expect(msg.timestamp).toBeDefined();
    });

    it('creates an agent response message', () => {
      const msg = createMessage(MessageType.AGENT_RESPONSE, {
        content: 'Hi there',
        conversationId: 'conv-1',
        messageId: 'msg-1',
        role: 'assistant' as const,
        done: true
      });
      expect(msg.type).toBe(MessageType.AGENT_RESPONSE);
      expect(msg.payload.content).toBe('Hi there');
      expect(msg.payload.conversationId).toBe('conv-1');
      expect(msg.payload.done).toBe(true);
    });

    it('creates a page context message', () => {
      const msg = createMessage(MessageType.PAGE_CONTEXT, {
        url: 'https://example.com',
        title: 'Example',
        content: 'Page content'
      });
      expect(msg.type).toBe(MessageType.PAGE_CONTEXT);
      expect(msg.payload.url).toBe('https://example.com');
    });

    it('generates unique IDs', () => {
      const msg1 = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      const msg2 = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      expect(msg1.id).not.toBe(msg2.id);
    });

    it('generates valid timestamps', () => {
      const before = Date.now();
      const msg = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      const after = Date.now();
      expect(msg.timestamp).toBeGreaterThanOrEqual(before);
      expect(msg.timestamp).toBeLessThanOrEqual(after);
    });
  });

  describe('type guards', () => {
    it('validates agent response message', () => {
      const msg = createMessage(MessageType.AGENT_RESPONSE, {
        content: 'Hi there',
        conversationId: 'conv-1',
        done: true
      });
      expect(isAgentResponse(msg)).toBe(true);
    });

    it('rejects non-agent response message for isAgentResponse', () => {
      const msg = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      expect(isAgentResponse(msg)).toBe(false);
    });

    it('validates user input message', () => {
      const msg = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      expect(isUserInput(msg)).toBe(true);
    });

    it('rejects non-user input message for isUserInput', () => {
      const msg = createMessage(MessageType.AGENT_RESPONSE, {
        content: 'Hi',
        conversationId: 'conv-1',
        done: true
      });
      expect(isUserInput(msg)).toBe(false);
    });

    it('validates page context message', () => {
      const msg = createMessage(MessageType.PAGE_CONTEXT, {
        url: 'https://example.com',
        title: 'Example',
        content: 'Content'
      });
      expect(isPageContext(msg)).toBe(true);
    });

    it('rejects non-page context message for isPageContext', () => {
      const msg = createMessage(MessageType.USER_INPUT, { text: 'Hello' });
      expect(isPageContext(msg)).toBe(false);
    });
  });

  describe('MessageType enum', () => {
    it('has all expected message types', () => {
      expect(MessageType.USER_INPUT).toBe('USER_INPUT');
      expect(MessageType.GET_PAGE_CONTEXT).toBe('GET_PAGE_CONTEXT');
      expect(MessageType.AGENT_RESPONSE).toBe('AGENT_RESPONSE');
      expect(MessageType.AGENT_STATE_CHANGE).toBe('AGENT_STATE_CHANGE');
      expect(MessageType.TOOL_CALL).toBe('TOOL_CALL');
      expect(MessageType.PAGE_CONTEXT).toBe('PAGE_CONTEXT');
      expect(MessageType.EXECUTE_ACTION).toBe('EXECUTE_ACTION');
      expect(MessageType.HIGHLIGHT_ELEMENT).toBe('HIGHLIGHT_ELEMENT');
    });
  });
});
