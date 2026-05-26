import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// Create container in Shadow DOM for style isolation
function mountUI(): void {
  // Check if already mounted
  if (document.getElementById('browser-agent-container')) {
    return;
  }

  // Create container
  const container = document.createElement('div');
  container.id = 'browser-agent-container';

  // Create Shadow DOM for style isolation
  const shadowRoot = container.attachShadow({ mode: 'open' });

  // Inject styles into Shadow DOM
  const styleElement = document.createElement('style');
  // Styles will be injected by Vite build
  // For now, we'll use inline styles via Tailwind

  // Create root element for React
  const rootElement = document.createElement('div');
  rootElement.id = 'browser-agent-root';
  shadowRoot.appendChild(styleElement);
  shadowRoot.appendChild(rootElement);

  // Mount to body
  document.body.appendChild(container);

  // Mount React app
  const root = createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountUI);
} else {
  mountUI();
}

// Handle page unload
window.addEventListener('beforeunload', () => {
  // Cleanup if needed
});
