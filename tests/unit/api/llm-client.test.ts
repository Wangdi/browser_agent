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
      expect(config1).not.toBe(config2); // Different references
      expect(config1).toEqual(config2); // Same values
    });

    it('updateConfig() merges partial config', () => {
      client.updateConfig({ model: 'gpt-4' });
      expect(client.getConfig().model).toBe('gpt-4');
      expect(client.getConfig().provider).toBe('openai'); // Unchanged
      expect(client.getConfig().apiKey).toBe('test-openai-key'); // Unchanged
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
      expect(systemPrompt).toContain('{"tool": "tool_name", "params": {...}}');
    });

    it('handles empty tools array', () => {
      const systemPrompt = client.buildSystemPrompt([]);
      expect(systemPrompt).toContain('Available tools:');
      expect(systemPrompt).toContain('You are a helpful browser assistant');
      // Empty tools result in empty line after "Available tools:"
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
  });

  // ============================================
  // chat() method
  // ============================================
  describe('chat()', () => {
    const openAIResponse = {
      choices: [{ message: { content: 'Hello! How can I help you?' } }],
    };

    it('success without streaming', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      const result = await client.chat(mockMessages, mockTools);

      expect(result).toBe('Hello! How can I help you?');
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

      expect(result).toBe('Hello there!');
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

    it('sends tools in request when provided', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => openAIResponse,
      });

      await client.chat(mockMessages, mockTools);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.tools).toEqual(mockTools);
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
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      await openAIClient.chat(mockMessages, []);

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.openai.com/v1/chat/completions');
    });

    it('uses Anthropic endpoint', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
      const anthropicResponse = {
        content: [{ text: 'Anthropic response' }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => anthropicResponse });

      await anthropicClient.chat(mockMessages, []);

      expect(fetchMock.mock.calls[0][0]).toBe('https://api.anthropic.com/v1/messages');
    });

    it('uses Google endpoint with model in URL', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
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
      // TypeScript would catch this at compile time, but runtime safety test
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
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => openAIResponse });

      await openAIClient.chat(mockMessages, []);

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['Authorization']).toBe('Bearer test-openai-key');
    });

    it('sets Anthropic headers with x-api-key and anthropic-version', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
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
      expect(result).toBe('OpenAI response content');
    });

    it('extracts Anthropic format', async () => {
      const anthropicClient = new LLMClient(mockAnthropicConfig);
      const anthropicResponse = {
        content: [{ text: 'Anthropic response content' }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => anthropicResponse });

      const result = await anthropicClient.chat(mockMessages, []);
      expect(result).toBe('Anthropic response content');
    });

    it('extracts Google format', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      const googleResponse = {
        candidates: [{ content: { parts: [{ text: 'Google ' }, { text: 'response' }] } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      const result = await googleClient.chat(mockMessages, []);
      expect(result).toBe('Google response');
    });

    it('extracts single part from Google format', async () => {
      const googleClient = new LLMClient(mockGoogleConfig);
      const googleResponse = {
        candidates: [{ content: { parts: [{ text: 'Single part response' }] } }],
      };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => googleResponse });

      const result = await googleClient.chat(mockMessages, []);
      expect(result).toBe('Single part response');
    });

    it('returns empty string for unknown format', async () => {
      const unknownResponse = { some: 'unknown format' };
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => unknownResponse });

      const result = await client.chat(mockMessages, []);
      expect(result).toBe('');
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

      expect(result).toBe('Streamed content');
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

      expect(result).toBe('text');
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
      expect(result).toBe('valid');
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
      expect(result).toBe('Part1Part2');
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
      expect(result).toBe('Final');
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
      expect(result).toBe('content');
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
      expect(result).toBe('content');
    });

    it('returns empty for non-OpenAI stream format', async () => {
      // The current implementation only handles OpenAI stream format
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
      // Non-OpenAI format returns empty string from extractStreamContent
      expect(result).toBe('');
    });
  });
});
