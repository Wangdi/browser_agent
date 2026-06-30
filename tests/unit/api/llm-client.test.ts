import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LLMClient } from '@/background/api/llm-client';
import type { LLMConfig, Message } from '@/shared/types';
import type { ToolDefinition } from '@/background/tools/types';

describe('LLMClient', () => {
  let client: LLMClient;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchMock: any;

  const mockOpenAIConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'test-openai-key',
    model: 'gpt-4o-mini',
  };

  const mockAnthropicConfig: LLMConfig = {
    provider: 'anthropic',
    apiKey: 'test-anthropic-key',
    model: 'claude-3-opus',
  };

  const mockGoogleConfig: LLMConfig = {
    provider: 'google',
    apiKey: 'test-google-key',
    model: 'gemini-pro',
  };

  const mockTools: ToolDefinition[] = [
    {
      name: 'click_element',
      description: 'Click on an element',
      parameters: { type: 'object', properties: { selector: { type: 'string' } } },
    },
    {
      name: 'extract_text',
      description: 'Extract text from page',
      parameters: { type: 'object', properties: {} },
    },
  ];

  const mockMessages: Message[] = [
    { id: '1', role: 'user', content: 'Hello', timestamp: Date.now() },
    { id: '2', role: 'assistant', content: 'Hi there!', timestamp: Date.now() },
    { id: '3', role: 'user', content: 'How are you?', timestamp: Date.now() },
  ];

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock;
    client = new LLMClient(mockOpenAIConfig);
    // Disable retries for predictable error tests
    client.setRetryConfig({ maxRetries: 0 });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================
  // Constructor and Config
  // ============================================
  describe('constructor and config', () => {
    it('creates client with config', () => {
      expect(client.getConfig().provider).toBe('openai');
      expect(client.getConfig().apiKey).toBe('test-openai-key');
      expect(client.getConfig().model).toBe('gpt-4o-mini');
    });

    it('getConfig() returns a copy of config', () => {
      const config1 = client.getConfig();
      const config2 = client.getConfig();
      expect(config1).not.toBe(config2);
      expect(config1).toEqual(config2);
    });

    it('updateConfig() merges partial config', () => {
      client.updateConfig({ model: 'gpt-4' });
      expect(client.getConfig().model).toBe('gpt-4');
      expect(client.getConfig().provider).toBe('openai');
      expect(client.getConfig().apiKey).toBe('test-openai-key');
    });

    it('updateConfig() can change provider', () => {
      client.updateConfig({ provider: 'anthropic', model: 'claude-3-opus' });
      expect(client.getConfig().provider).toBe('anthropic');
      expect(client.getConfig().model).toBe('claude-3-opus');
    });

    it('updateConfig() can update apiKey', () => {
      client.updateConfig({ apiKey: 'new-key' });
      expect(client.getConfig().apiKey).toBe('new-key');
    });
  });

  // ============================================
  // buildSystemPrompt()
  // ============================================
  describe('buildSystemPrompt()', () => {
    it('includes tool descriptions', () => {
      const systemPrompt = client.buildSystemPrompt(mockTools);
      expect(systemPrompt).toContain('click_element');
      expect(systemPrompt).toContain('Click on an element');
      expect(systemPrompt).toContain('extract_text');
      expect(systemPrompt).toContain('Extract text from page');
    });

    it('includes base instructions', () => {
      const systemPrompt = client.buildSystemPrompt(mockTools);
      expect(systemPrompt).toContain('You are a helpful browser assistant');
      expect(systemPrompt).toContain('Available tools:');
    });

    it('handles empty tools array', () => {
      const systemPrompt = client.buildSystemPrompt([]);
      expect(systemPrompt).toContain('Available tools:');
      expect(systemPrompt).toContain('You are a helpful browser assistant');
      expect(systemPrompt).not.toContain('- undefined');
    });

    it('formats single tool correctly', () => {
      const singleTool: ToolDefinition[] = [
        { name: 'single_tool', description: 'A single tool', parameters: { type: 'object' } },
      ];
      const systemPrompt = client.buildSystemPrompt(singleTool);
      expect(systemPrompt).toContain('- single_tool: A single tool');
    });
  });

  // ============================================
  // formatMessages()
  // ============================================
  describe('formatMessages()', () => {
    it('formats message array', () => {
      const formatted = client.formatMessages(mockMessages);
      expect(formatted).toHaveLength(3);
      expect(formatted[0]).toEqual({ role: 'user', content: 'Hello' });
      expect(formatted[1]).toEqual({ role: 'assistant', content: 'Hi there!' });
      expect(formatted[2]).toEqual({ role: 'user', content: 'How are you?' });
    });

    it('preserves message order', () => {
      const formatted = client.formatMessages(mockMessages);
      const roles = formatted.map((m) => m.role);
      expect(roles).toEqual(['user', 'assistant', 'user']);
    });

    it('handles empty messages array', () => {
      const formatted = client.formatMessages([]);
      expect(formatted).toHaveLength(0);
      expect(formatted).toEqual([]);
    });

    it('handles system role messages', () => {
      const messagesWithSystem: Message[] = [
        { id: '1', role: 'system', content: 'System message', timestamp: Date.now() },
        { id: '2', role: 'user', content: 'User message', timestamp: Date.now() },
      ];
      const formatted = client.formatMessages(messagesWithSystem);
      expect(formatted).toHaveLength(2);
      expect(formatted[0].role).toBe('system');
      expect(formatted[0].content).toBe('System message');
    });

    it('excludes id and timestamp from formatted messages', () => {
      const formatted = client.formatMessages(mockMessages);
      const keys = Object.keys(formatted[0]);
      expect(keys).toEqual(['role', 'content']);
      expect(keys).not.toContain('id');
      expect(keys).not.toContain('timestamp');
    });

    it('formats tool result messages with tool_call_id', () => {
      const toolMessages: Message[] = [
        {
          id: '1',
          role: 'tool',
          content: JSON.stringify({ tool: 'click', result: { clicked: true } }),
          timestamp: Date.now(),
          toolCallId: 'call-abc',
        },
      ];
      const formatted = client.formatMessages(toolMessages);
      expect(formatted[0].role).toBe('tool');
      expect(formatted[0].tool_call_id).toBe('call-abc');
      expect(formatted[0].name).toBe('click');
    });

    it('formats assistant messages with native tool_calls', () => {
      const assistantMessages: Message[] = [
        {
          id: '1',
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
          toolCalls: [
            { id: 'call-1', name: 'click', arguments: { selector: '#btn' } },
          ],
        },
      ];
      const formatted = client.formatMessages(assistantMessages);
      expect(formatted[0].role).toBe('assistant');
      expect(formatted[0].tool_calls).toBeDefined();
      expect(formatted[0].tool_calls).toHaveLength(1);
      expect(formatted[0].tool_calls![0].id).toBe('call-1');
      expect(formatted[0].tool_calls![0].type).toBe('function');
      expect(formatted[0].tool_calls![0].function.name).toBe('click');
      expect(JSON.parse(formatted[0].tool_calls![0].function.arguments)).toEqual({ selector: '#btn' });
    });
  });

  // ============================================
  // formatToolsForOpenAI()
  // ============================================
  describe('formatToolsForOpenAI()', () => {
    it('wraps tools in OpenAI function format', () => {
      const formatted = client.formatToolsForOpenAI(mockTools);
      expect(formatted).toHaveLength(2);
      expect(formatted[0].type).toBe('function');
      expect(formatted[0].function.name).toBe('click_element');
      expect(formatted[0].function.description).toBe('Click on an element');
    });

    it('handles empty tools array', () => {
      const formatted = client.formatToolsForOpenAI([]);
      expect(formatted).toHaveLength(0);
    });
  });

  // ============================================
  // chat() method
  // ============================================
  describe('chat()', () => {
    const openAIResponse = {
      choices: [{ message: { content: 'Hello! How can I help you?' } }],
    };

    it('success without streaming returns {content, toolCalls}', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      const result = await client.chat(mockMessages, mockTools);

      expect(result.content).toBe('Hello! How can I help you?');
      expect(result.toolCalls).toEqual([]);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe('https://api.openai.com/v1/chat/completions');
      expect(options.method).toBe('POST');
      expect(options.headers['Content-Type']).toBe('application/json');
      expect(options.headers['Authorization']).toBe('Bearer test-openai-key');
    });

    it('success with streaming callback', async () => {
      const streamChunks = ['Hello', ' there', '!'];
      const streamContent = streamChunks.map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}`).join('\n');
      const streamData = `${streamContent}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const streamedChunks: string[] = [];
      const result = await client.chat(mockMessages, mockTools, (chunk) => {
        streamedChunks.push(chunk);
      });

      expect(result.content).toBe('Hello there!');
      expect(result.toolCalls).toEqual([]);
      expect(streamedChunks).toEqual(['Hello', ' there', '!']);
    });

    it('handles API errors', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      });

      await expect(client.chat(mockMessages, mockTools)).rejects.toThrow('LLM API error: 401 - Unauthorized');
    });

    it('handles 500 server errors', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error',
      });

      await expect(client.chat(mockMessages, mockTools)).rejects.toThrow('LLM API error: 500 - Internal Server Error');
    });

    it('handles 429 rate limit errors', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 429,
        text: async () => 'Rate limit exceeded',
      });

      await expect(client.chat(mockMessages, mockTools)).rejects.toThrow('LLM API error: 429 - Rate limit exceeded');
    });

    it('handles streaming API errors', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      });

      const onStream = vi.fn();
      await expect(client.chat(mockMessages, mockTools, onStream)).rejects.toThrow('LLM API error: 401 - Unauthorized');
      expect(onStream).not.toHaveBeenCalled();
    });

    it('handles missing response body in streaming', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: null,
      });

      const onStream = vi.fn();
      await expect(client.chat(mockMessages, mockTools, onStream)).rejects.toThrow('No response body');
    });

    it('sends tools in OpenAI function format when provided', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      await client.chat(mockMessages, mockTools);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.tools).toBeDefined();
      expect(body.tools).toHaveLength(2);
      expect(body.tools[0]).toEqual({
        type: 'function',
        function: {
          name: 'click_element',
          description: 'Click on an element',
          parameters: { type: 'object', properties: { selector: { type: 'string' } } },
        },
      });
    });

    it('does not send tools in request when empty', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      await client.chat(mockMessages, []);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.tools).toBeUndefined();
    });

    it('includes system prompt in request', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      await client.chat(mockMessages, mockTools);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.messages[0].role).toBe('system');
      expect(body.messages[0].content).toContain('You are a helpful browser assistant');
    });

    it('includes formatted messages after system prompt', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      await client.chat(mockMessages, mockTools);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.messages).toHaveLength(4); // 1 system + 3 user/assistant messages
      expect(body.messages[1]).toEqual({ role: 'user', content: 'Hello' });
    });

    it('extracts native tool calls from OpenAI response', async () => {
      const toolCallResponse = {
        choices: [{
          message: {
            content: null,
            tool_calls: [{
              id: 'call_abc',
              type: 'function',
              function: { name: 'click_element', arguments: '{"selector":"#btn"}' },
            }],
          },
        }],
      };
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => toolCallResponse,
      });

      const result = await client.chat(mockMessages, mockTools);

      expect(result.content).toBe('');
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls[0].id).toBe('call_abc');
      expect(result.toolCalls[0].function.name).toBe('click_element');
      expect(result.toolCalls[0].function.arguments).toBe('{"selector":"#btn"}');
    });
  });

  // ============================================
  // getEndpoint() - tested through chat()
  // ============================================
  describe('getEndpoint() through chat()', () => {
    const openAIResponse = {
      choices: [{ message: { content: 'Response' } }],
    };

    it('uses OpenAI endpoint', async () => {
      const openAIClient = new LLMClient(mockOpenAIConfig);
      openAIClient.setRetryConfig({ maxRetries: 0 });
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      await openAIClient.chat(mockMessages, []);

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.openai.com/v1/chat/completions');
    });

    it('uses Anthropic endpoint', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
      anthropicClient.setRetryConfig({ maxRetries: 0 });
      const anthropicResponse = {
        content: [{ text: 'Anthropic response' }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => anthropicResponse });

      await anthropicClient.chat(mockMessages, []);

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.anthropic.com/v1/messages');
    });

    it('uses Google endpoint with model in URL', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      googleClient.setRetryConfig({ maxRetries: 0 });
      const googleResponse = {
        candidates: [{ content: { parts: [{ text: 'Google response' }] } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      await googleClient.chat(mockMessages, []);

      expect(fetchMock.mock.calls[0][0]).toBe(
        'https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent'
      );
    });

    it('throws for unknown provider after config update', async () => {
      client.updateConfig({ provider: 'unknown' as LLMConfig['provider'] });
      await expect(client.chat(mockMessages, [])).rejects.toThrow('Unknown provider: unknown');
    });
  });

  // ============================================
  // getHeaders() - tested through chat()
  // ============================================
  describe('getHeaders() through chat()', () => {
    const openAIResponse = {
      choices: [{ message: { content: 'Response' } }],
    };

    it('sets OpenAI headers with Authorization', async () => {
      const openAIClient = new LLMClient(mockOpenAIConfig);
      openAIClient.setRetryConfig({ maxRetries: 0 });
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      await openAIClient.chat(mockMessages, []);

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['Authorization']).toBe('Bearer test-openai-key');
    });

    it('sets Anthropic headers with x-api-key and anthropic-version', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
      anthropicClient.setRetryConfig({ maxRetries: 0 });
      const anthropicResponse = { content: [{ text: 'Response' }] };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => anthropicResponse });

      await anthropicClient.chat(mockMessages, []);

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['x-api-key']).toBe('test-anthropic-key');
      expect(headers['anthropic-version']).toBe('2023-06-01');
      expect(headers['Authorization']).toBeUndefined();
    });

    it('sets Google headers with x-goog-api-key', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      googleClient.setRetryConfig({ maxRetries: 0 });
      const googleResponse = { candidates: [{ content: { parts: [{ text: 'Response' }] } }] };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      await googleClient.chat(mockMessages, []);

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['x-goog-api-key']).toBe('test-google-key');
      expect(headers['Authorization']).toBeUndefined();
    });

    it('updates headers when config changes', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      client.updateConfig({ apiKey: 'new-api-key' });
      await client.chat(mockMessages, []);

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Authorization']).toBe('Bearer new-api-key');
    });
  });

  // ============================================
  // extractContent() - tested through chat()
  // ============================================
  describe('extractContent() through chat()', () => {
    it('extracts OpenAI format', async () => {
      const openAIResponse = {
        choices: [{ message: { content: 'OpenAI response content' } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      const result = await client.chat(mockMessages, []);
      expect(result.content).toBe('OpenAI response content');
      expect(result.toolCalls).toEqual([]);
    });

    it('extracts Anthropic format', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
      anthropicClient.setRetryConfig({ maxRetries: 0 });
      const anthropicResponse = {
        content: [{ text: 'Anthropic response content' }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => anthropicResponse });

      const result = await anthropicClient.chat(mockMessages, []);
      expect(result.content).toBe('Anthropic response content');
      expect(result.toolCalls).toEqual([]);
    });

    it('extracts Google format', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      googleClient.setRetryConfig({ maxRetries: 0 });
      const googleResponse = {
        candidates: [{ content: { parts: [{ text: 'Google ' }, { text: 'response' }] } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      const result = await googleClient.chat(mockMessages, []);
      expect(result.content).toBe('Google response');
      expect(result.toolCalls).toEqual([]);
    });

    it('extracts single part from Google format', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      googleClient.setRetryConfig({ maxRetries: 0 });
      const googleResponse = {
        candidates: [{ content: { parts: [{ text: 'Single part response' }] } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      const result = await googleClient.chat(mockMessages, []);
      expect(result.content).toBe('Single part response');
    });

    it('returns empty content for unknown format', async () => {
      const unknownResponse = { some: 'unknown format' };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => unknownResponse });

      const result = await client.chat(mockMessages, []);
      expect(result.content).toBe('');
      expect(result.toolCalls).toEqual([]);
    });
  });

  // ============================================
  // extractStreamContent() - tested through streaming
  // ============================================
  describe('extractStreamContent() through streaming', () => {
    it('extracts OpenAI stream format with delta content', async () => {
      const streamData = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Streamed ' } }] })}\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'content' } }] })}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const chunks: string[] = [];
      const result = await client.chat(mockMessages, [], (chunk) => chunks.push(chunk));

      expect(result.content).toBe('Streamed content');
      expect(result.toolCalls).toEqual([]);
      expect(chunks).toEqual(['Streamed ', 'content']);
    });

    it('handles empty delta content', async () => {
      const streamData = `data: ${JSON.stringify({ choices: [{ delta: {} }] })}\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'text' } }] })}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const chunks: string[] = [];
      const result = await client.chat(mockMessages, [], (chunk) => chunks.push(chunk));

      expect(result.content).toBe('text');
      expect(chunks).toEqual(['text']);
    });

    it('skips invalid JSON in stream', async () => {
      const streamData = `data: invalid json\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'valid' } }] })}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('valid');
    });

    it('handles multiple chunks in single read', async () => {
      const chunk1 = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Part1' } }] })}\n`;
      const chunk2 = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Part2' } }] })}\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(chunk1) })
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(chunk2) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('Part1Part2');
    });

    it('handles [DONE] marker', async () => {
      const streamData = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Final' } }] })}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('Final');
    });

    it('filters empty lines in stream', async () => {
      const streamData = `\n\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'content' } }] })}\n\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('content');
    });

    it('ignores lines not starting with "data: "', async () => {
      const streamData = `: this is a comment\nevent: message\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'content' } }] })}\nretry: 5000\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('content');
    });

    it('returns empty content for non-OpenAI stream format', async () => {
      const streamData = `data: ${JSON.stringify({ content: [{ text: 'Anthropic stream' }] })}\ndata: [DONE]\n`;

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, [], () => {});
      expect(result.content).toBe('');
    });

    it('extracts tool calls from stream', async () => {
      // Simulate a streaming tool call: first chunk has the tool call id+name,
      // second chunk has arguments, then finish_reason triggers completion
      const streamData = [
        `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_1', type: 'function', function: { name: 'click', arguments: '' } }] } }] })}`,
        `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '{"x":1}' } }] } }] })}`,
        `data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'tool_calls' }] })}`,
        'data: [DONE]',
      ].join('\n') + '\n';

      const mockReader = {
        read: vi
          .fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode(streamData) })
          .mockResolvedValueOnce({ done: true, value: undefined }),
      };

      fetchMock.mockResolvedValueOnce({
        ok: true,
        body: { getReader: () => mockReader },
      });

      const result = await client.chat(mockMessages, mockTools, () => {});

      expect(result.content).toBe('');
      expect(result.toolCalls).toHaveLength(1);
      expect(result.toolCalls[0].id).toBe('call_1');
      expect(result.toolCalls[0].function.name).toBe('click');
      expect(result.toolCalls[0].function.arguments).toBe('{"x":1}');
    });
  });

  // ============================================
  // Retry logic
  // ============================================
  describe('retry logic', () => {
    it('retries on 429 then succeeds', async () => {
      client.setRetryConfig({ maxRetries: 2, baseDelay: 1, maxDelay: 10 });

      const successResponse = { choices: [{ message: { content: 'Success after retry' } }] };

      fetchMock
        .mockResolvedValueOnce({ ok: false, status: 429, text: async () => 'Rate limit exceeded' })
        .mockResolvedValueOnce({ ok: true, json: async () => successResponse });

      const result = await client.chat(mockMessages, []);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(result.content).toBe('Success after retry');
    });

    it('retries on 500 then gives up', async () => {
      client.setRetryConfig({ maxRetries: 1, baseDelay: 1, maxDelay: 10 });

      fetchMock
        .mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'Internal Server Error' })
        .mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'Internal Server Error' });

      await expect(client.chat(mockMessages, [])).rejects.toThrow('LLM API error: 500 - Internal Server Error');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('does not retry on 401', async () => {
      client.setRetryConfig({ maxRetries: 3, baseDelay: 1, maxDelay: 10 });

      fetchMock.mockResolvedValueOnce({ ok: false, status: 401, text: async () => 'Unauthorized' });

      await expect(client.chat(mockMessages, [])).rejects.toThrow('LLM API error: 401 - Unauthorized');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
