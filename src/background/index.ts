import { AgentLoop } from './agent/loop';
import { registerBuiltInTools } from './tools/built-in';
import {
  MessageType,
  createMessage,
  type BaseMessage,
  type UserInputPayload,
  type AgentResponsePayload,
  type AgentStatePayload,
} from '@/shared/messaging';
import type { LLMConfig } from '@/shared/types';
import { STORAGE_KEYS } from '@/shared/constants';

// Register built-in tools
registerBuiltInTools();

// Agent instance
let agentLoop: AgentLoop | null = null;

// Initialize agent with stored config
async function initAgent(): Promise<void> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.LLM_CONFIG);
  const config = result[STORAGE_KEYS.LLM_CONFIG] as LLMConfig | undefined;

  if (config?.apiKey) {
    agentLoop = new AgentLoop(config);
    setupAgentCallbacks();
  }
}

function setupAgentCallbacks(): void {
  if (!agentLoop) return;

  agentLoop.onMessage((message) => {
    // Only forward assistant and tool messages to the UI.
    // User messages are added optimistically by the UI hook,
    // and system/error messages are conveyed via state changes.
    if (message.role !== 'assistant' && message.role !== 'tool') return;

    chrome.runtime.sendMessage(
      createMessage(MessageType.AGENT_RESPONSE, {
        content: message.content,
        conversationId: agentLoop!.getConversationId() ?? '',
        messageId: message.id,
        role: message.role,
        done: agentLoop!.getState() === 'idle',
      } as AgentResponsePayload)
    );
  });

  agentLoop.onStateChange((state) => {
    chrome.runtime.sendMessage(
      createMessage(MessageType.AGENT_STATE_CHANGE, {
        state,
      } as AgentStatePayload)
    );
  });
}

// Handle messages from UI and content scripts
chrome.runtime.onMessage.addListener(
  (message: BaseMessage, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse);
    return true;
  }
);

async function handleMessage(
  message: BaseMessage,
  _sender: chrome.runtime.MessageSender
): Promise<unknown> {
  switch (message.type) {
    case MessageType.USER_INPUT: {
      const { text } = message.payload as UserInputPayload;

      if (!agentLoop) {
        return { error: 'Agent not initialized. Please configure API key.' };
      }

      try {
        const result = await agentLoop.start(text);
        return { success: result.success, error: result.error };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    }

    case MessageType.GET_PAGE_CONTEXT: {
      // Forward to active tab's content script
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        const response = await chrome.tabs.sendMessage(tab.id, message);
        return response;
      }
      return { error: 'No active tab' };
    }

    default:
      return { error: `Unknown message type: ${message.type}` };
  }
}

// Handle extension icon click
chrome.action.onClicked.addListener(() => {
  // Open or focus the extension UI
  // For MVP, we'll use content script UI
});

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  initAgent();
});

// Initialize on startup
chrome.runtime.onStartup.addListener(() => {
  initAgent();
});

// Handle storage changes
chrome.storage.onChanged.addListener((changes) => {
  if (changes[STORAGE_KEYS.LLM_CONFIG]) {
    initAgent();
  }
});

// Export for testing
export { agentLoop, initAgent };
