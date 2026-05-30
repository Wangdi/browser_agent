import type { Conversation, ConversationExport, Message } from '@/shared/types';

const STORAGE_KEY = 'browser_agent_conversations';
const CURRENT_CONV_KEY = 'browser_agent_current';

export class ConversationStorage {
  private conversations: Map<string, Conversation> = new Map();

  async load(): Promise<void> {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    const storedData = data[STORAGE_KEY];
    if (storedData && typeof storedData === 'string') {
      const list: Conversation[] = JSON.parse(storedData);
      this.conversations = new Map(list.map((c) => [c.id, c]));
    }
  }

  async save(): Promise<void> {
    const list = Array.from(this.conversations.values());
    await chrome.storage.local.set({ [STORAGE_KEY]: JSON.stringify(list) });
  }

  getAll(): Conversation[] {
    return Array.from(this.conversations.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }

  get(id: string): Conversation | undefined {
    return this.conversations.get(id);
  }

  async create(title: string = 'New Conversation'): Promise<Conversation> {
    const conversation: Conversation = {
      id: `conv-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      title,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.conversations.set(conversation.id, conversation);
    await this.save();
    return conversation;
  }

  async addMessage(conversationId: string, message: Omit<Message, 'id' | 'timestamp'>): Promise<Message> {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const newMessage: Message = {
      ...message,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      timestamp: Date.now(),
    };

    conversation.messages.push(newMessage);
    conversation.updatedAt = Date.now();

    // Auto-update title from first user message
    if (conversation.title === 'New Conversation' && message.role === 'user') {
      conversation.title = message.content.slice(0, 50) + (message.content.length > 50 ? '...' : '');
    }

    await this.save();
    return newMessage;
  }

  async updateMessage(
    conversationId: string,
    messageId: string,
    updates: Partial<Message>
  ): Promise<void> {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return;

    const messageIndex = conversation.messages.findIndex((m) => m.id === messageId);
    if (messageIndex === -1) return;

    conversation.messages[messageIndex] = {
      ...conversation.messages[messageIndex],
      ...updates,
    };
    conversation.updatedAt = Date.now();
    await this.save();
  }

  async delete(conversationId: string): Promise<void> {
    this.conversations.delete(conversationId);
    await this.save();
  }

  async deleteAll(): Promise<void> {
    this.conversations.clear();
    await this.save();
  }

  async export(conversationId: string): Promise<ConversationExport | null> {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return null;

    return {
      version: '1.0.0',
      exportedAt: Date.now(),
      conversation,
    };
  }

  async exportAll(): Promise<ConversationExport[]> {
    return Array.from(this.conversations.values()).map((conversation) => ({
      version: '1.0.0',
      exportedAt: Date.now(),
      conversation,
    }));
  }

  async import(data: ConversationExport): Promise<Conversation> {
    const conversation: Conversation = {
      ...data.conversation,
      id: `conv-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`, // Generate new ID
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.conversations.set(conversation.id, conversation);
    await this.save();
    return conversation;
  }

  async getCurrentId(): Promise<string | null> {
    const data = await chrome.storage.local.get(CURRENT_CONV_KEY);
    const id = data[CURRENT_CONV_KEY] as string | undefined;
    return id ?? null;
  }

  async setCurrentId(id: string | null): Promise<void> {
    if (id) {
      await chrome.storage.local.set({ [CURRENT_CONV_KEY]: id });
    } else {
      await chrome.storage.local.remove(CURRENT_CONV_KEY);
    }
  }

  // Get conversation statistics
  getStats(): {
    totalConversations: number;
    totalMessages: number;
    oldestConversation: number | null;
    newestConversation: number | null;
  } {
    const conversations = this.getAll();
    const totalMessages = conversations.reduce((sum, c) => sum + c.messages.length, 0);

    return {
      totalConversations: conversations.length,
      totalMessages,
      oldestConversation: conversations.length > 0 ? conversations[conversations.length - 1].createdAt : null,
      newestConversation: conversations.length > 0 ? conversations[0].createdAt : null,
    };
  }

  // Search conversations
  search(query: string): Conversation[] {
    const lowerQuery = query.toLowerCase();
    return this.getAll().filter(
      (c) =>
        c.title.toLowerCase().includes(lowerQuery) ||
        c.messages.some((m) => m.content.toLowerCase().includes(lowerQuery))
    );
  }

  // Prune old conversations
  async pruneOlderThan(days: number): Promise<number> {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    let deleted = 0;

    for (const [id, conversation] of this.conversations) {
      if (conversation.updatedAt < cutoff) {
        this.conversations.delete(id);
        deleted++;
      }
    }

    if (deleted > 0) {
      await this.save();
    }

    return deleted;
  }
}

// Singleton instance
export const conversationStorage = new ConversationStorage();
