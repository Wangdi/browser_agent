import React from 'react';
import type { LLMConfig } from '@/shared/types';
import { STORAGE_KEYS, DEFAULTS } from '@/shared/constants';

interface SettingsPanelProps {
  onClose: () => void;
}

const PROVIDERS: Array<{ value: LLMConfig['provider']; label: string }> = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'google', label: 'Google AI' },
  { value: 'custom', label: 'Custom (Ollama, LM Studio, etc.)' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const [config, setConfig] = React.useState<LLMConfig>({
    provider: 'openai',
    apiKey: '',
    model: DEFAULTS.LLM_MODEL,
    endpoint: '',
  });
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS.LLM_CONFIG, (result) => {
      const stored = result[STORAGE_KEYS.LLM_CONFIG] as LLMConfig | undefined;
      if (stored) {
        setConfig(stored);
      }
    });
  }, []);

  const handleSave = () => {
    chrome.storage.local.set({ [STORAGE_KEYS.LLM_CONFIG]: config });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleProviderChange = (provider: LLMConfig['provider']) => {
    const defaultModels: Record<LLMConfig['provider'], string> = {
      openai: 'gpt-4o-mini',
      anthropic: 'claude-3-5-sonnet-20241022',
      google: 'gemini-1.5-flash',
      custom: '',
    };
    setConfig({
      ...config,
      provider,
      model: defaultModels[provider] || config.model,
    });
  };

  const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';
  const labelClass = 'block text-xs font-medium text-gray-600 mb-1';

  return (
    <div className="agent-panel full-panel">
      {/* Header */}
      <div className="p-3 border-b border-gray-200 flex justify-between items-center">
        <span className="font-medium text-gray-700">Settings</span>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Close settings"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {/* Settings Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Provider */}
        <div>
          <label className={labelClass}>LLM Provider</label>
          <select
            value={config.provider}
            onChange={(e) => handleProviderChange(e.target.value as LLMConfig['provider'])}
            className={inputClass}
          >
            {PROVIDERS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        {/* API Key */}
        <div>
          <label className={labelClass}>API Key</label>
          <input
            type="password"
            value={config.apiKey}
            onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
            placeholder="Enter your API key"
            className={inputClass}
          />
        </div>

        {/* Model */}
        <div>
          <label className={labelClass}>Model</label>
          <input
            type="text"
            value={config.model}
            onChange={(e) => setConfig({ ...config, model: e.target.value })}
            placeholder="e.g. gpt-4o-mini"
            className={inputClass}
          />
        </div>

        {/* Custom Endpoint (only for custom provider) */}
        {config.provider === 'custom' && (
          <div>
            <label className={labelClass}>Custom Endpoint</label>
            <input
              type="text"
              value={config.endpoint || ''}
              onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
              placeholder="http://localhost:11434/v1/chat/completions"
              className={inputClass}
            />
          </div>
        )}

        {/* Save feedback */}
        {saved && (
          <div className="text-sm text-green-600 bg-green-50 rounded-lg px-3 py-2">
            Settings saved. The agent will use the new configuration.
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-3 flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          Save
        </button>
      </div>
    </div>
  );
};
