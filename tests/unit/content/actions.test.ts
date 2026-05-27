import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DOMActionExecutor, type DOMAction } from '@/content/dom/actions';

describe('DOMActionExecutor', () => {
  let executor: DOMActionExecutor;

  beforeEach(() => {
    executor = new DOMActionExecutor();
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  describe('execute', () => {
    describe('click action', () => {
      it('clicks on existing element successfully', async () => {
        const clickHandler = vi.fn();
        document.body.innerHTML = '<button id="test-btn">Click Me</button>';
        const button = document.getElementById('test-btn');
        button?.addEventListener('click', clickHandler);

        const result = await executor.execute({
          type: 'click',
          selector: '#test-btn',
        });

        expect(result.success).toBe(true);
        expect(clickHandler).toHaveBeenCalledTimes(1);
      });

      it('returns error when element not found', async () => {
        const result = await executor.execute({
          type: 'click',
          selector: '#non-existent',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Element not found: #non-existent');
      });

      it('returns error when selector is missing', async () => {
        const result = await executor.execute({
          type: 'click',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Selector required for click action');
      });

      it('clicks on different element types', async () => {
        document.body.innerHTML = `
          <a id="link" href="#">Link</a>
          <div id="div" role="button">Div Button</div>
          <span id="span">Span</span>
        `;

        const linkHandler = vi.fn();
        const divHandler = vi.fn();
        const spanHandler = vi.fn();

        document.getElementById('link')?.addEventListener('click', linkHandler);
        document.getElementById('div')?.addEventListener('click', divHandler);
        document.getElementById('span')?.addEventListener('click', spanHandler);

        await executor.execute({ type: 'click', selector: '#link' });
        await executor.execute({ type: 'click', selector: '#div' });
        await executor.execute({ type: 'click', selector: '#span' });

        expect(linkHandler).toHaveBeenCalledTimes(1);
        expect(divHandler).toHaveBeenCalledTimes(1);
        expect(spanHandler).toHaveBeenCalledTimes(1);
      });
    });

    describe('type action', () => {
      it('types into input element successfully', async () => {
        const inputHandler = vi.fn();
        const changeHandler = vi.fn();
        document.body.innerHTML = '<input id="test-input" type="text" />';
        const input = document.getElementById('test-input') as HTMLInputElement;
        input?.addEventListener('input', inputHandler);
        input?.addEventListener('change', changeHandler);

        const result = await executor.execute({
          type: 'type',
          selector: '#test-input',
          value: 'Hello World',
        });

        expect(result.success).toBe(true);
        expect(input.value).toBe('Hello World');
        expect(inputHandler).toHaveBeenCalledTimes(1);
        expect(changeHandler).toHaveBeenCalledTimes(1);
      });

      it('types into textarea element successfully', async () => {
        document.body.innerHTML = '<textarea id="test-textarea"></textarea>';
        const textarea = document.getElementById('test-textarea') as HTMLTextAreaElement;

        const result = await executor.execute({
          type: 'type',
          selector: '#test-textarea',
          value: 'Multi-line\ntext content',
        });

        expect(result.success).toBe(true);
        expect(textarea.value).toBe('Multi-line\ntext content');
      });

      it('returns error when element not found', async () => {
        const result = await executor.execute({
          type: 'type',
          selector: '#non-existent',
          value: 'test',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Element not found: #non-existent');
      });

      it('returns error when selector is missing', async () => {
        const result = await executor.execute({
          type: 'type',
          value: 'test',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Selector and value required for type action');
      });

      it('returns error when value is undefined', async () => {
        document.body.innerHTML = '<input id="test-input" type="text" />';

        const result = await executor.execute({
          type: 'type',
          selector: '#test-input',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Selector and value required for type action');
      });

      it('allows empty string as value', async () => {
        document.body.innerHTML = '<input id="test-input" type="text" value="existing" />';
        const input = document.getElementById('test-input') as HTMLInputElement;

        const result = await executor.execute({
          type: 'type',
          selector: '#test-input',
          value: '',
        });

        expect(result.success).toBe(true);
        expect(input.value).toBe('');
      });

      it('overwrites existing value', async () => {
        document.body.innerHTML = '<input id="test-input" type="text" value="old value" />';
        const input = document.getElementById('test-input') as HTMLInputElement;

        await executor.execute({
          type: 'type',
          selector: '#test-input',
          value: 'new value',
        });

        expect(input.value).toBe('new value');
      });
    });

    describe('scroll action', () => {
      it('scrolls to specified coordinates', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        const result = await executor.execute({
          type: 'scroll',
          x: 100,
          y: 200,
        });

        expect(result.success).toBe(true);
        expect(scrollToSpy).toHaveBeenCalledWith({
          top: 200,
          left: 100,
          behavior: 'smooth',
        });

        scrollToSpy.mockRestore();
      });

      it('uses default coordinates (0, 0) when not specified', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        const result = await executor.execute({
          type: 'scroll',
        });

        expect(result.success).toBe(true);
        expect(scrollToSpy).toHaveBeenCalledWith({
          top: 0,
          left: 0,
          behavior: 'smooth',
        });

        scrollToSpy.mockRestore();
      });

      it('uses smooth behavior by default', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        await executor.execute({
          type: 'scroll',
          x: 50,
          y: 150,
        });

        const callArgs = scrollToSpy.mock.calls[0][0] as ScrollToOptions;
        expect(callArgs.behavior).toBe('smooth');

        scrollToSpy.mockRestore();
      });

      it('scrolls with only x coordinate', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        const result = await executor.execute({
          type: 'scroll',
          x: 300,
        });

        expect(result.success).toBe(true);
        expect(scrollToSpy).toHaveBeenCalledWith({
          top: 0,
          left: 300,
          behavior: 'smooth',
        });

        scrollToSpy.mockRestore();
      });

      it('scrolls with only y coordinate', async () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        const result = await executor.execute({
          type: 'scroll',
          y: 500,
        });

        expect(result.success).toBe(true);
        expect(scrollToSpy).toHaveBeenCalledWith({
          top: 500,
          left: 0,
          behavior: 'smooth',
        });

        scrollToSpy.mockRestore();
      });
    });

    describe('hover action', () => {
      it('hovers on element successfully', async () => {
        const mouseEnterHandler = vi.fn();
        document.body.innerHTML = '<div id="hover-target">Hover Me</div>';
        const element = document.getElementById('hover-target');
        element?.addEventListener('mouseenter', mouseEnterHandler);

        const result = await executor.execute({
          type: 'hover',
          selector: '#hover-target',
        });

        expect(result.success).toBe(true);
        expect(mouseEnterHandler).toHaveBeenCalledTimes(1);
      });

      it('returns error when element not found', async () => {
        const result = await executor.execute({
          type: 'hover',
          selector: '#non-existent',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Element not found: #non-existent');
      });

      it('returns error when selector is missing', async () => {
        const result = await executor.execute({
          type: 'hover',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Selector required for hover action');
      });

      it('dispatches mouseenter event with bubbles option', async () => {
        document.body.innerHTML = `
          <div id="parent">
            <div id="child">Child</div>
          </div>
        `;

        const parentHandler = vi.fn();
        document.getElementById('parent')?.addEventListener('mouseenter', parentHandler);

        await executor.execute({
          type: 'hover',
          selector: '#child',
        });

        expect(parentHandler).toHaveBeenCalledTimes(1);
      });
    });

    describe('highlight action', () => {
      it('highlights element with blue outline', async () => {
        document.body.innerHTML = '<div id="highlight-target">Highlight Me</div>';
        const element = document.getElementById('highlight-target') as HTMLElement;

        const result = await executor.execute({
          type: 'highlight',
          selector: '#highlight-target',
        });

        expect(result.success).toBe(true);
        expect(element.style.outline).toBe('2px solid #3B82F6');
        expect(element.style.outlineOffset).toBe('2px');
      });

      it('returns error when element not found', async () => {
        const result = await executor.execute({
          type: 'highlight',
          selector: '#non-existent',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Element not found: #non-existent');
      });

      it('returns error when selector is missing', async () => {
        const result = await executor.execute({
          type: 'highlight',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Selector required for highlight action');
      });

      it('overrides existing outline styles', async () => {
        document.body.innerHTML = '<div id="styled-element" style="outline: 1px solid red;">Styled</div>';
        const element = document.getElementById('styled-element') as HTMLElement;

        await executor.execute({
          type: 'highlight',
          selector: '#styled-element',
        });

        expect(element.style.outline).toBe('2px solid #3B82F6');
        expect(element.style.outlineOffset).toBe('2px');
      });

      it('works with various element types', async () => {
        document.body.innerHTML = `
          <button id="btn">Button</button>
          <input id="input" type="text" />
          <img id="img" src="test.jpg" />
        `;

        await executor.execute({ type: 'highlight', selector: '#btn' });
        await executor.execute({ type: 'highlight', selector: '#input' });
        await executor.execute({ type: 'highlight', selector: '#img' });

        const btn = document.getElementById('btn') as HTMLElement;
        const input = document.getElementById('input') as HTMLElement;
        const img = document.getElementById('img') as HTMLElement;

        expect(btn.style.outline).toBe('2px solid #3B82F6');
        expect(input.style.outline).toBe('2px solid #3B82F6');
        expect(img.style.outline).toBe('2px solid #3B82F6');
      });
    });

    describe('unknown action type', () => {
      it('returns error for unknown action type', async () => {
        const result = await executor.execute({
          type: 'unknown' as DOMAction['type'],
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Unknown action type: unknown');
      });

      it('returns error for invalid action type string', async () => {
        const result = await executor.execute({
          type: 'drag' as DOMAction['type'],
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Unknown action type: drag');
      });
    });

    describe('error handling', () => {
      it('catches and returns error message from thrown Error', async () => {
        // Mock querySelector to throw an error
        vi.spyOn(document, 'querySelector').mockImplementationOnce(() => {
          throw new Error('Custom error message');
        });

        const result = await executor.execute({
          type: 'click',
          selector: '#test',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Custom error message');

        vi.restoreAllMocks();
      });

      it('catches and returns generic message for non-Error throws', async () => {
        vi.spyOn(document, 'querySelector').mockImplementationOnce(() => {
          throw 'String error';
        });

        const result = await executor.execute({
          type: 'click',
          selector: '#test',
        });

        expect(result.success).toBe(false);
        expect(result.error).toBe('Unknown error');

        vi.restoreAllMocks();
      });
    });

    describe('complex selectors', () => {
      it('works with class selectors', async () => {
        document.body.innerHTML = '<button class="primary-btn">Click</button>';
        const clickHandler = vi.fn();
        document.querySelector('.primary-btn')?.addEventListener('click', clickHandler);

        const result = await executor.execute({
          type: 'click',
          selector: '.primary-btn',
        });

        expect(result.success).toBe(true);
        expect(clickHandler).toHaveBeenCalledTimes(1);
      });

      it('works with attribute selectors', async () => {
        document.body.innerHTML = '<button data-testid="submit-btn">Submit</button>';
        const clickHandler = vi.fn();
        document.querySelector('[data-testid="submit-btn"]')?.addEventListener('click', clickHandler);

        const result = await executor.execute({
          type: 'click',
          selector: '[data-testid="submit-btn"]',
        });

        expect(result.success).toBe(true);
        expect(clickHandler).toHaveBeenCalledTimes(1);
      });

      it('works with complex selectors', async () => {
        document.body.innerHTML = `
          <div class="container">
            <ul>
              <li class="item active">Item 1</li>
              <li class="item">Item 2</li>
            </ul>
          </div>
        `;

        const result = await executor.execute({
          type: 'highlight',
          selector: '.container ul li.item.active',
        });

        expect(result.success).toBe(true);
      });
    });
  });
});
