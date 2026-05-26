# Browser Agent Extension Design Spec

> AI-powered browser extension for intelligent web interaction and automation

## Overview

A general-purpose browser agent that provides intelligent assistance for information consumption, task automation, page interaction, and content processing. The agent operates with task-level autonomy - users provide goals, the agent plans and executes, with confirmation at key decision points.

## Design Decisions Summary

| Dimension | Decision |
|-----------|----------|
| **Target Users** | General users + Knowledge workers |
| **LLM Backend** | Cloud API (BYOK), optional local model |
| **Autonomy Level** | Task-level - user gives goal, agent plans/executes, confirm at key points |
| **Extensibility** | Built-in tools + Plugin system + MCP protocol + Skills |
| **UI Form** | Floating orb + expandable panels |
| **Cross-tab** | Full cross-tab capability |
| **Content Output** | Markdown rendering |
| **Data Storage** | Local only (browser storage) |
| **Open Source** | MIT License |
| **Tech Stack** | React + TypeScript |
| **Backend** | Lightweight optional backend for API proxy, auth, subscriptions |

---

## 1. Core Architecture

### Agent Loop

```
User Input → Intent Parse → Plan → Execute Tools → Observe → Continue/Confirm → Complete
```

### Core Components

| Component | Responsibility |
|-----------|---------------|
| **Intent Parser** | Parse user intent, identify task type |
| **Planner** | Generate execution plan, break down subtasks |
| **Executor** | Schedule tool execution, manage dependencies |
| **Observer** | Collect execution results, decide whether to continue |
| **Memory** | Short-term context + optional long-term memory |

### Confirmation Mechanism

Triggers user confirmation when:
- Involving sensitive operations (payment, delete, submit)
- Execution plan changes
- User interrupts

---

## 2. Extension Architecture (Manifest V3)

```
┌─────────────────────────────────────────────────────────────┐
│                    Chrome Extension (MV3)                    │
├─────────────────────────────────────────────────────────────┤
│  Service Worker (Background)                                │
│  ├── Agent Core Engine                                      │
│  ├── Tool Registry                                          │
│  ├── MCP Client Manager                                     │
│  ├── Cross-Tab Coordinator                                  │
│  └── API Proxy (optional)                                   │
├─────────────────────────────────────────────────────────────┤
│  Content Scripts (per tab)                                  │
│  ├── DOM Observer                                           │
│  ├── Action Executor (click, type, scroll)                  │
│  ├── Page Content Extractor                                 │
│  └── Overlay Renderer (highlight, annotations)              │
├─────────────────────────────────────────────────────────────┤
│  UI Components                                              │
│  ├── Floating Orb (entry point)                             │
│  ├── Mini Panel (quick actions)                             │
│  ├── Full Panel (conversation, settings)                    │
│  └── Toast/Notifications                                    │
└─────────────────────────────────────────────────────────────┘
```

### Communication Architecture

| Path | Method |
|------|--------|
| UI ↔ Service Worker | `chrome.runtime.sendMessage` |
| Service Worker ↔ Content Script | `chrome.tabs.sendMessage` |
| Cross-tab coordination | Service Worker as central hub |
| MCP Server communication | WebSocket / stdio (via native messaging) |

### Required Permissions

- `activeTab` - Current tab operations
- `tabs` - Cross-tab capability
- `scripting` - Script injection
- `storage` - Local storage
- `nativeMessaging` - MCP local connection (optional)

---

## 3. UI/UX Design

### Floating Orb Interaction

```
┌──────────────────────────────────────────────────────────────────┐
│  Web Page                                                        │
│                                                                  │
│                                    ┌─────┐                       │
│                                    │ ● │  ← Floating Orb (idle) │
│                                    └─────┘                       │
│                                                                  │
│  ┌─────────────────────────┐                                    │
│  │ Mini Panel              │  ← Click orb to expand             │
│  │ ┌─────────────────────┐ │                                    │
│  │ │ 💬 Enter task...    │ │                                    │
│  │ └─────────────────────┘ │                                    │
│  │ [Summarize] [Translate] │                                    │
│  └─────────────────────────┘                                    │
│                                                                  │
│  ┌─────────────────────────────────────┐                        │
│  │ Full Panel (expandable/draggable)   │                        │
│  │ ┌─────────────────────────────────┐ │                        │
│  │ │ Conversation Area               │ │                        │
│  │ │                                 │ │                        │
│  │ │ Agent: Let me summarize...      │ │                        │
│  │ │ ┌─────────────────────────────┐ │ │                        │
│  │ │ │ ## Summary                  │ │ │                        │
│  │ │ │ - Point 1                   │ │ │                        │
│  │ │ │ - Point 2                   │ │ │                        │
│  │ │ └─────────────────────────────┘ │ │                        │
│  │ └─────────────────────────────────┘ │                        │
│  │ ┌─────────────────────────────────┐ │                        │
│  │ │ Input box...           [Send]   │ │                        │
│  │ └─────────────────────────────────┘ │                        │
│  └─────────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────────┘
```

### State Design

| State | Orb Appearance | Description |
|-------|---------------|-------------|
| **Idle** | Gray, static | Waiting for user input |
| **Thinking** | Blue pulse animation | Agent is thinking |
| **Acting** | Green spinning | Executing actions |
| **WaitingConfirm** | Orange highlight | Waiting for user confirmation |
| **Error** | Red flashing | Execution error |

### Page Interaction Visual Feedback

- **Action Highlight**: When executing click/type, highlight target element border
- **Reading Indicator**: When summarizing/translating, show light overlay on processing area
- **Annotation Layer**: Support adding temporary annotations/notes on page

---

## 4. Capability Extension System

### Four-Layer Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Capability Layers                       │
├─────────────────────────────────────────────────────────────┤
│ Layer 1: Built-in Tools (原子操作)                           │
│ ├── Page Actions: click, type, scroll, hover, select        │
│ ├── Content: summarize, translate, extract, explain         │
│ ├── Navigation: navigate, back, forward, reload             │
│ └── UI: highlight, annotate, screenshot                     │
├─────────────────────────────────────────────────────────────┤
│ Layer 2: Plugin System (外部工具扩展)                        │
│ ├── Manifest: plugin.json (name, version, permissions)      │
│ ├── Tools: Register tool definitions + execution functions   │
│ ├── UI Extensions: Panel extensions, quick actions           │
│ └── Storage: Plugin isolated storage space                   │
├─────────────────────────────────────────────────────────────┤
│ Layer 3: MCP Protocol (外部服务连接)                         │
│ ├── MCP Client: Connect to external MCP Servers              │
│ ├── Tool Discovery: Auto-discover available tools            │
│ ├── Resource Access: Read external resources                 │
│ └── Prompt Templates: Use predefined prompt templates        │
├─────────────────────────────────────────────────────────────┤
│ Layer 4: Skills (任务工作流)                                 │
│ ├── Built-in Skills: Predefined task workflows               │
│ ├── User Skills: User-created custom workflows               │
│ ├── Skill Composition: Tools + Prompts + Flow                │
│ └── Skill Sharing: Import/Export skill definitions           │
└─────────────────────────────────────────────────────────────┘
```

### Layer Comparison

| Layer | Purpose | Granularity | Creator | Example |
|-------|---------|-------------|---------|---------|
| **Built-in Tools** | Core capabilities | Atomic operation | Developers | `click`, `summarize` |
| **Plugin System** | Extend tools | Atomic operation | Developers (code) | `save_to_notion` |
| **MCP Protocol** | External services | Atomic operation | External servers | `query_database` |
| **Skills** | Task workflows | Complete task | Agent / Users | `research-topic` |

---

### Plugin System (Layer 2)

**Purpose**: Extend atomic capabilities with external tools.

Plugins register new **tools** - single atomic operations that can be called by the Agent.

#### Plugin Manifest Schema

```json
{
  "id": "com.example.notion-plugin",
  "name": "Notion Integration",
  "version": "1.0.0",
  "description": "Save content to Notion",
  "permissions": ["storage", "network"],
  "tools": [
    {
      "name": "save_to_notion",
      "description": "Save page content to Notion database",
      "parameters": {
        "type": "object",
        "properties": {
          "title": { "type": "string" },
          "content": { "type": "string" },
          "database_id": { "type": "string" }
        },
        "required": ["title", "content"]
      }
    }
  ],
  "ui": {
    "quickActions": ["save_to_notion"]
  }
}
```

#### Plugin vs Skill Example

**Plugin (Tool-level)**:
```typescript
// A single atomic tool
registerTool({
  name: "search_google",
  description: "Search Google for results",
  execute: async (query) => { ... }
})
```

**Skill (Task-level)** - uses multiple tools:
```yaml
name: research-topic
description: Research a topic and produce a summary
prompt: |
  You are researching {topic}.
  1. Use search_google to find relevant sources
  2. Use summarize to extract key points
  3. Use save_to_notion to store results
tools: [search_google, summarize, save_to_notion]
```

---

### Skill Layer (Layer 4)

**Purpose**: Predefined task workflows combining tools, prompts, and execution flow.

Skills are higher-level abstractions that orchestrate multiple tools to complete a task.

#### Skill Definition Schema

```yaml
# skill manifest
id: com.browseragent.skills.research-topic
name: research-topic
version: 1.0.0
description: Research a topic and produce a comprehensive summary
author: system | user

# skill configuration
trigger:
  keywords: [research, investigate, look into]
  examples:
    - "Research the latest AI developments"
    - "Look into React 19 features"

# skill composition
prompt: |
  You are researching the topic: {topic}

  Follow these steps:
  1. Search for relevant information using search tools
  2. Read and analyze the top results
  3. Synthesize findings into a structured summary
  4. Include sources and citations

  Output format:
  - Overview
  - Key Findings
  - Sources

tools:
  - search_google
  - summarize
  - extract

flow:
  - step: search
    tool: search_google
    params:
      query: "{topic}"
  - step: analyze
    tool: summarize
    params:
      content: "{search.results}"
  - step: output
    type: markdown

# optional: confirmation before execution
requiresConfirm: false

# optional: estimated time
estimatedTime: 30s
```

#### Built-in Skills

| Skill | Description | Tools Used |
|-------|-------------|------------|
| `summarize-page` | Summarize current page content | `extract`, `summarize` |
| `translate-selection` | Translate selected text | `extract`, `translate` |
| `fill-form` | Auto-fill form with provided data | `click`, `type`, `select` |
| `research-topic` | Research and summarize a topic | `navigate`, `extract`, `summarize` |
| `compare-pages` | Compare content across tabs | `switchTab`, `extract`, `summarize` |
| `extract-data` | Extract structured data from page | `extract`, `transform` |
| `batch-download` | Download multiple resources | `click`, `navigate` |

#### User Skills

Users can create custom skills through:

1. **Conversation-based creation**: "Save this workflow as a skill"
2. **Manual definition**: Edit skill YAML/JSON
3. **Import**: Load skill from file or URL

#### Skill Storage

```
chrome.storage.local
├── skills/
│   ├── built-in/           # System skills (read-only)
│   │   ├── summarize-page.yaml
│   │   └── research-topic.yaml
│   ├── user/               # User-created skills
│   │   └── my-workflow.yaml
│   └── imported/           # Imported skills
│       └── shared-skill.yaml
```

---

### Unified Tool Interface

All tools from Built-in, Plugin, and MCP layers share the same interface:

```typescript
interface Tool {
  name: string;                    // Tool name
  description: string;             // Description for LLM understanding
  parameters: JSONSchema;          // Parameter schema
  execute: (params: any) => Promise<ToolResult>;
  requiresConfirm?: boolean;       // Whether user confirmation required
  riskLevel?: 'low' | 'medium' | 'high';
}

interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  requiresFollowUp?: boolean;
}
```

---

### MCP Integration Architecture

```
┌──────────────────┐     WebSocket/stdio     ┌──────────────────┐
│  Extension       │ ◄──────────────────────►│  MCP Server      │
│  MCP Client      │                         │  (External)      │
├──────────────────┤                         ├──────────────────┤
│ - Connection Mgmt│                         │ - tools/list     │
│ - Tool Discovery │                         │ - tools/call     │
│ - Resource Proxy │                         │ - resources/list │
│ - Error Handling │                         │ - prompts/list   │
└──────────────────┘                         └──────────────────┘
```

---

## 5. Backend Service Design

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Backend Service (Optional)               │
├─────────────────────────────────────────────────────────────┤
│  Core Services                                               │
│  ├── API Gateway / Proxy                                    │
│  │   └── Solve CORS, proxy OpenAI/Claude/Gemini APIs        │
│  ├── Auth Service (optional)                                │
│  │   └── OAuth / API Key management                         │
│  └── Subscription Service (optional)                        │
│      └── User subscription, quota management                │
├─────────────────────────────────────────────────────────────┤
│  Data Layer (optional)                                       │
│  ├── User Settings Sync                                     │
│  ├── Conversation History                                   │
│  └── Custom Plugins Storage                                 │
├─────────────────────────────────────────────────────────────┤
│  Deployment                                                  │
│  ├── Self-hosted (Docker)                                   │
│  └── Official Cloud (optional)                              │
└─────────────────────────────────────────────────────────────┘
```

### Operating Modes

| Mode | Features | Dependencies |
|------|----------|--------------|
| **Frontend-only** | Full Agent functionality, user brings API Key | Browser extension only |
| **Cloud Service** | API proxy, cloud sync, subscriptions | Extension + backend service |

### API Proxy Design

```typescript
// User configuration
interface UserConfig {
  mode: 'local' | 'cloud';

  // Local mode
  apiKeys?: {
    openai?: string;
    anthropic?: string;
    google?: string;
  };

  // Cloud mode
  cloudToken?: string;
}

// Request routing
POST /api/chat/completions
→ Verify user identity
→ Route to corresponding LLM API
→ Stream response
```

---

## 6. Data Storage Design

### Local Storage Structure

```
chrome.storage.local
├── config/
│   ├── llmConfig: { provider, apiKey, model, ... }
│   ├── uiConfig: { theme, position, fontSize, ... }
│   └── mcpServers: [{ name, url, enabled }, ...]
├── plugins/
│   ├── installed: [{ id, version, enabled }, ...]
│   └── {pluginId}/settings: { ... }
├── skills/
│   ├── built-in: [{ id, name, ... }, ...]
│   ├── user: [{ id, name, ... }, ...]
│   └── imported: [{ id, name, ... }, ...]
├── history/
│   └── conversations: [{ id, title, messages, timestamp }, ...]
└── cache/
    └── pageContexts: Map<tabId, pageInfo>
```

---

## 7. Built-in Tools

### Page Actions

| Tool | Description | Risk Level |
|------|-------------|------------|
| `click` | Click page element | medium |
| `type` | Input text | medium |
| `scroll` | Scroll page | low |
| `hover` | Hover element | low |
| `select` | Select dropdown option | medium |
| `upload` | Upload file | high |
| `submit` | Submit form | high |

### Content Processing

| Tool | Description | Risk Level |
|------|-------------|------------|
| `summarize` | Summarize page/selection | low |
| `translate` | Translate content | low |
| `extract` | Extract structured data | low |
| `explain` | Explain concept/code | low |
| `ask` | Q&A based on content | low |

### Navigation

| Tool | Description | Risk Level |
|------|-------------|------------|
| `navigate` | Go to URL | medium |
| `back` / `forward` | History navigation | low |
| `reload` | Refresh page | low |
| `switchTab` | Switch tab | low |

### Annotation

| Tool | Description | Risk Level |
|------|-------------|------------|
| `highlight` | Highlight element | low |
| `annotate` | Add annotation | low |
| `screenshot` | Take screenshot | low |

---

## 8. Security & Privacy

### Security Measures

1. **API Key Encryption** - Use `chrome.storage.local` + encryption
2. **Sensitive Operation Confirmation** - `riskLevel: high` tools require user confirmation
3. **Minimal Permissions** - Request permissions on demand, plugin isolation
4. **CSP Compliance** - Strictly follow extension CSP policies
5. **Input Validation** - All tool parameters validated against schema

### Privacy Design

- All data stored locally by default
- User can optionally enable cloud sync
- No usage data collection (unless user actively uploads logs)
- Open source code auditable

---

## 9. Project Structure

```
browser-agent-extension/
├── src/
│   ├── background/                 # Service Worker
│   │   ├── index.ts
│   │   ├── agent/                  # Agent Core
│   │   │   ├── loop.ts            # Agent Loop
│   │   │   ├── planner.ts         # Task planning
│   │   │   └── executor.ts        # Executor
│   │   ├── tools/                  # Tool system
│   │   │   ├── registry.ts        # Tool registry
│   │   │   ├── built-in/          # Built-in tools
│   │   │   └── types.ts           # Type definitions
│   │   ├── mcp/                    # MCP integration
│   │   │   ├── client.ts
│   │   │   └── discovery.ts
│   │   └── api/                    # API proxy
│   │       └── proxy.ts
│   ├── content/                    # Content Script
│   │   ├── index.ts
│   │   ├── dom/                    # DOM operations
│   │   │   ├── observer.ts
│   │   │   ├── actions.ts
│   │   │   └── extractor.ts
│   │   └── overlay/                # Page overlay
│   │       ├── highlight.ts
│   │       └── annotate.ts
│   ├── ui/                         # UI components
│   │   ├── floating-orb/
│   │   ├── mini-panel/
│   │   ├── full-panel/
│   │   └── shared/
│   ├── plugins/                    # Plugin system
│   │   ├── loader.ts
│   │   └── sandbox.ts
│   ├── skills/                     # Skill system
│   │   ├── registry.ts
│   │   ├── executor.ts
│   │   └── creator.ts
│   └── shared/                     # Shared code
│       ├── types.ts
│       ├── constants.ts
│       └── utils.ts
├── public/
│   ├── manifest.json
│   └── icons/
├── backend/                        # Optional backend
│   ├── src/
│   │   ├── api/
│   │   ├── auth/
│   │   └── subscription/
│   └── Dockerfile
├── docs/
│   └── superpowers/specs/
├── tests/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 10. Development Phases

### Phase 1: MVP (Core Features)
- Agent Loop basic implementation
- Floating orb + basic conversation UI
- Built-in tools: Content processing (summarize, translate, extract)
- Single LLM support

### Phase 2: Action Capabilities
- Page action tools
- Interaction feedback (highlight, overlay)
- Multi-LLM support (BYOK)

### Phase 3: Extension Ecosystem
- Plugin system
- MCP protocol integration
- Skills system (built-in skills)
- Cross-tab capabilities

### Phase 4: User Skills & Cloud
- User skill creation
- Skill import/export
- Backend service (optional)
- User authentication
- Cloud sync

---

## License

MIT License
