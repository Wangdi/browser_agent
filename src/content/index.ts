import { PageExtractor } from './dom/extractor';
import { DOMActionExecutor, type DOMAction } from './dom/actions';
import { MessageType, createMessage, type BaseMessage } from '@/shared/messaging';

const extractor = new PageExtractor();
const actionExecutor = new DOMActionExecutor();

// Listen for messages from background
chrome.runtime.onMessage.addListener(
  (message: BaseMessage, _sender, sendResponse) => {
    handleMessage(message).then(sendResponse);
    return true; // Keep channel open for async response
  }
);

async function handleMessage(message: BaseMessage): Promise<unknown> {
  switch (message.type) {
    case MessageType.GET_PAGE_CONTEXT: {
      const content = extractor.extractFull();
      return createMessage(MessageType.PAGE_CONTEXT, {
        url: content.metadata.url,
        title: content.metadata.title,
        content: content.text,
        selection: content.selection,
      });
    }

    case MessageType.EXECUTE_ACTION: {
      const action = message.payload as DOMAction;
      const result = await actionExecutor.execute(action);
      return { success: result.success, error: result.error };
    }

    case MessageType.HIGHLIGHT_ELEMENT: {
      const { selector } = message.payload as { selector: string };
      const result = await actionExecutor.execute({
        type: 'highlight',
        selector,
      });
      return { success: result.success, error: result.error };
    }

    default:
      return { success: false, error: `Unknown message type: ${message.type}` };
  }
}

// Export for testing
export { extractor, actionExecutor };
