import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AgentLoop } from '@/background/agent/loop';
import { globalToolRegistry } from '@/background/tools/registry';
import type { LLMConfig, Message } from '@/shared/types';

describe('AgentLoop', () => {
  let agentLoop: AgentLoop;
  const mockLLMConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'test-key',
    model: 'gpt-4o-mini',
  };

  beforeEach(() => {
    globalToolRegistry.clear();
    agentLoop = new AgentLoop(mockLLMConfig);
  });

  it('initializes with idle state', () => {
    expect(agentLoop.getState()).toBe('idle');
  });

  it('starts a conversation', async () => {
    const messages: Message[] = [];
    const onMessage = vi.fn((msg: Message) => messages.push(msg));

    agentLoop.onMessage(onMessage);
    await agentLoop.start('Hello');

    expect(onMessage).toHaveBeenCalled();
  });

  it('changes state during processing', async () => {
    const stateChanges: string[] = [];
    agentLoop.onStateChange((state) => stateChanges.push(state));

    // Start will change state to thinking
    const startPromise = agentLoop.start('Hello');

    // Give it a tick to process
    await new Promise((resolve) => setTimeout(resolve, 0));

    // State should have changed
    expect(stateChanges.length).toBeGreaterThan(0);
  });

  it('stops processing', () => {
    agentLoop.stop();
    expect(agentLoop.getState()).toBe('idle');
  });
});
