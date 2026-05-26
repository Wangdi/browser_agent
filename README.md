# Browser Agent Extension

An AI-powered browser assistant for intelligent web interaction. This Chrome extension (MV3) provides a floating UI that connects to LLM APIs to help users interact with web pages through natural language commands.

## Features

- **Floating Orb UI**: Minimalist interface that stays out of your way
- **Expandable Panel**: Full-featured chat interface with conversation history
- **LLM Integration**: Connect to OpenAI or other compatible APIs
- **Page Interaction**: Extract content, summarize pages, translate text
- **Tool System**: Extensible tool architecture for custom capabilities
- **Conversation Management**: Persistent storage of chat history

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Chrome Browser                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐  │
│  │   Web Page  │    │  Extension  │    │    Extension UI     │  │
│  │   (DOM)     │◄──►│   Content   │◄──►│   (Floating Orb)    │  │
│  │             │    │   Script    │    │                     │  │
│  └─────────────┘    └──────┬──────┘    └──────────┬──────────┘  │
│                            │                       │             │
│                            │    Chrome Runtime     │             │
│                            │       Messages        │             │
│                            ▼                       ▼             │
│                     ┌──────────────────────────────────┐        │
│                     │        Service Worker            │        │
│                     │          Background              │        │
│                     ├──────────────────────────────────┤        │
│                     │  ┌─────────────┐  ┌───────────┐  │        │
│                     │  │ Agent Loop  │  │   Tool    │  │        │
│                     │  │             │  │ Registry  │  │        │
│                     │  └──────┬──────┘  └─────┬─────┘  │        │
│                     │         │               │        │        │
│                     │         ▼               ▼        │        │
│                     │  ┌──────────────────────────┐    │        │
│                     │  │      LLM Client          │    │        │
│                     │  └────────────┬─────────────┘    │        │
│                     └───────────────┼──────────────────┘        │
│                                     │                            │
└─────────────────────────────────────┼────────────────────────────┘
                                      │
                                      ▼
                            ┌─────────────────┐
                            │   LLM API       │
                            │  (OpenAI, etc)  │
                            └─────────────────┘
```

### Components

| Component | Description |
|-----------|-------------|
| **Content Script** | Injected into web pages for DOM interaction |
| **Background (Service Worker)** | Handles LLM communication and tool execution |
| **UI** | Floating orb and expandable panel for user interaction |
| **Tool Registry** | Manages built-in and custom tools |
| **Agent Loop** | Orchestrates LLM calls and tool execution |

## Development Setup

### Prerequisites

- Node.js 18+
- npm 9+
- Chrome/Chromium browser

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd browser_agent

# Install dependencies
npm install
```

### Development

```bash
# Start development build with watch mode
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint
```

### Build

```bash
# Production build
npm run build
```

The build output will be in the `dist/` directory.

### Testing

```bash
# Run tests once
npm run test:run

# Run tests in watch mode
npm test

# Run tests with coverage
npm run test:coverage
```

## Loading the Extension in Chrome

1. Build the extension:
   ```bash
   npm run build
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top right)

4. Click "Load unpacked"

5. Select the `dist/` folder from this project

6. The extension icon should appear in your toolbar

### Configuration

1. Click the extension icon to open the floating orb
2. Expand to the full panel
3. Navigate to Settings
4. Enter your LLM API endpoint and API key
5. Select your preferred model

## Project Structure

```
browser_agent/
├── dist/                    # Build output
├── public/
│   ├── manifest.json        # Extension manifest
│   └── icons/               # Extension icons
├── src/
│   ├── background/          # Service worker code
│   │   ├── agent/           # Agent loop implementation
│   │   ├── api/             # LLM client
│   │   └── tools/           # Tool registry and built-ins
│   ├── content/             # Content script
│   │   └── dom/             # DOM extraction and actions
│   ├── shared/              # Shared utilities and types
│   └── ui/                  # React UI components
│       └── hooks/           # Custom React hooks
├── tests/
│   ├── e2e/                 # End-to-end tests
│   └── unit/                # Unit tests
├── docs/                    # Documentation
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Tech Stack

- **Framework**: React 19
- **Language**: TypeScript 6
- **Build Tool**: Vite 8
- **Styling**: TailwindCSS 4
- **Testing**: Vitest
- **Test Utils**: Testing Library

## Available Tools

The extension includes built-in tools:

| Tool | Description |
|------|-------------|
| `extract` | Extract text content from the current page |
| `summarize` | Generate a summary of page content |
| `translate` | Translate selected or page text |

## API Configuration

The extension supports OpenAI-compatible APIs. Configure in Settings:

```typescript
interface LLMConfig {
  endpoint: string;    // e.g., "https://api.openai.com/v1"
  apiKey: string;      // Your API key
  model: string;       // e.g., "gpt-4o-mini"
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm run test:run`
5. Run linting: `npm run lint`
6. Submit a pull request

## License

MIT License

Copyright (c) 2024

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
