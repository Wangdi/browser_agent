export interface DOMAction {
  type: 'click' | 'type' | 'scroll' | 'hover' | 'highlight';
  selector?: string;
  x?: number;
  y?: number;
  value?: string;
}

export interface ActionResult {
  success: boolean;
  error?: string;
}

export class DOMActionExecutor {
  async execute(action: DOMAction): Promise<ActionResult> {
    try {
      switch (action.type) {
        case 'click':
          return this.executeClick(action);
        case 'type':
          return this.executeType(action);
        case 'scroll':
          return this.executeScroll(action);
        case 'hover':
          return this.executeHover(action);
        case 'highlight':
          return this.executeHighlight(action);
        default:
          return { success: false, error: `Unknown action type: ${(action as DOMAction).type}` };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private executeClick(action: DOMAction): ActionResult {
    if (!action.selector) {
      return { success: false, error: 'Selector required for click action' };
    }

    const element = document.querySelector(action.selector);
    if (!element) {
      return { success: false, error: `Element not found: ${action.selector}` };
    }

    (element as HTMLElement).click();
    return { success: true };
  }

  private executeType(action: DOMAction): ActionResult {
    if (!action.selector || action.value === undefined) {
      return { success: false, error: 'Selector and value required for type action' };
    }

    const element = document.querySelector(action.selector);
    if (!element) {
      return { success: false, error: `Element not found: ${action.selector}` };
    }

    const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
    inputElement.value = action.value;
    inputElement.dispatchEvent(new Event('input', { bubbles: true }));
    inputElement.dispatchEvent(new Event('change', { bubbles: true }));

    return { success: true };
  }

  private executeScroll(action: DOMAction): ActionResult {
    window.scrollTo({
      top: action.y || 0,
      left: action.x || 0,
      behavior: 'smooth',
    });
    return { success: true };
  }

  private executeHover(action: DOMAction): ActionResult {
    if (!action.selector) {
      return { success: false, error: 'Selector required for hover action' };
    }

    const element = document.querySelector(action.selector);
    if (!element) {
      return { success: false, error: `Element not found: ${action.selector}` };
    }

    const event = new MouseEvent('mouseenter', { bubbles: true });
    element.dispatchEvent(event);

    return { success: true };
  }

  private executeHighlight(action: DOMAction): ActionResult {
    if (!action.selector) {
      return { success: false, error: 'Selector required for highlight action' };
    }

    const element = document.querySelector(action.selector);
    if (!element) {
      return { success: false, error: `Element not found: ${action.selector}` };
    }

    const htmlElement = element as HTMLElement;
    htmlElement.style.outline = '2px solid #3B82F6';
    htmlElement.style.outlineOffset = '2px';

    return { success: true };
  }
}
