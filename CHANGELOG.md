# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added - 2026-01-XX

#### LLM Integration
- **Native OpenAI Function Calling** - Replace JSON regex parsing with proper tool calling
  - Support for `tool_calls` in streaming responses
  - Proper tool result handling in conversation
  - Compatible with OpenAI, Ollama, LM Studio, and other compatible APIs

- **Custom API Endpoint Support** - Connect to any OpenAI-compatible API
  - Ollama local models (`http://localhost:11434/v1`)
  - LM Studio (`http://localhost:1234/v1`)
  - vLLM, LocalAI, and other compatible servers
  - Custom authentication headers

- **Retry Mechanism** - Automatic retry with exponential backoff
  - Configurable max retries (default: 3)
  - Jitter to prevent thundering herd
  - Retry on rate limits (429) and server errors (5xx)

#### Tools
- **Search Tool** - Find text on the current page
  - Case-sensitive/insensitive search
  - XPath and context for each match
  - Configurable max results

- **Screenshot Tool** - Capture page or element screenshots
  - Full page or visible area
  - Element-specific capture via selector
  - PNG or JPEG format

- **Click Tool** - Interact with page elements
  - CSS selector or XPath targeting
  - Configurable wait after click
  - Event simulation for dynamic content

#### Conversation Management
- **Conversation Storage** - Persistent chat history
  - Chrome storage API integration
  - Auto-save conversations
  - Export/Import functionality (JSON)
  - Search across conversations
  - Prune old conversations

- **Conversation Operations**
  - Create, update, delete conversations
  - Auto-title from first message
  - Statistics and analytics

#### UI
- **Markdown Renderer** - Rich message formatting
  - Headers (h1-h3)
  - Bold, italic, inline code
  - Code blocks with language
  - Links, lists (ordered/unordered)

- **Dark Mode Support** - Theme switching
  - CSS variables for theming
  - Tailwind dark mode classes

#### CI/CD
- **GitHub Actions Workflow**
  - Lint and type check
  - Unit tests with coverage
  - Build extension artifacts
  - Release automation

### Changed
- `LLMClient.chat()` now returns `{ content, toolCalls }` instead of string
- `AgentLoop` uses native function calling instead of JSON parsing
- `ToolDefinition.parameters` now follows OpenAI function schema format
- Improved error messages with specific error codes

### Fixed
- Tool call parsing reliability issues
- Rate limiting handling
- Stream parsing for tool calls
- `formatMessages()` now correctly handles `role: 'tool'` messages with `tool_call_id`
- `extractStreamContent()` now checks `finish_reason` independently of `delta.tool_calls`
- Streaming multiple tool calls no longer loses the first call
- Background service worker filters messages correctly (assistant/tool only)
- Content script returns raw page context instead of wrapped BaseMessage
- Manifest now includes `scripting` and `tabs` permissions required by action tools
- Dead `toolResults` array removed from agent loop

### Added (continued)
- **Page Context Injection** - Agent loop fetches page context before processing
  - URL, title, content, and text selection sent as system message
  - Content truncated to 8000 chars to avoid token limits
  - Graceful fallback when content script is unavailable

- **Settings Panel** - UI for LLM configuration
  - Provider selection (OpenAI, Anthropic, Google, Custom)
  - API key, model, and custom endpoint fields
  - Persists to chrome.storage.local
  - Accessible from FullPanel header

---

## [0.1.0] - Initial Release

### Added
- Floating orb UI
- Expandable chat panel
- Basic LLM integration (OpenAI, Anthropic, Google)
- Tool system (extract, summarize, translate)
- Content script for DOM interaction
- Chrome extension manifest v3

---

## Roadmap

### Planned Features
- [ ] Code execution tool (sandboxed)
- [ ] Form filling tool
- [ ] Page navigation tool
- [ ] Multi-tab support
- [ ] Voice input
- [ ] Keyboard shortcuts
- [ ] Custom tool creation UI
- [ ] Conversation sharing
- [ ] Plugin system
