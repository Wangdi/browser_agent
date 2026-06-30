import { useState, useEffect, useCallback } from 'react';
import type { Message, AgentState } from '@/shared/types';
import {
  MessageType,
  createMessage,
  type BaseMessage,
  type AgentResponsePayload,
  type AgentStatePayload,
} from '@/shared/messaging';

interface UseAgentResult {
  messages: Message[];
  state: AgentState;
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => void;
}

export function useAgent(): UseAgentResult {
  const [messages, setMessages] = useState<Message[]>([]);
  const [state, setState] = useState<AgentState>('idle');

  // Listen for messages from background
  useEffect(() => {
    const listener = (message: BaseMessage) => {
      switch (message.type) {
        case MessageType.AGENT_RESPONSE: {
          const payload = message.payload as AgentResponsePayload;
          // Group streaming chunks by messageId; create new bubble on first chunk
          setMessages((prev) => {
            const existing = prev.find((m) => m.id === payload.messageId);
            if (existing) {
              return prev.map((m) =>
                m.id === payload.messageId
                  ? { ...m, content: payload.content, role: payload.role }
                  : m
              );
            }
            return [
              ...prev,
              {
                id: payload.messageId,
                role: payload.role,
                content: payload.content,
                timestamp: Date.now(),
              },
            ];
          });
          break;
        }

        case MessageType.AGENT_STATE_CHANGE: {
          const payload = message.payload as AgentStatePayload;
          setState(payload.state);
          break;
        }
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    // Add user message optimistically
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Send to background
    const message = createMessage(MessageType.USER_INPUT, { text });
    await chrome.runtime.sendMessage(message);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, state, sendMessage, clearMessages };
}
