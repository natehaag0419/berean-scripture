import { type Conversation, type Message } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getConversation(id: string): Promise<Conversation | undefined>;
  getAllConversations(): Promise<Conversation[]>;
  createConversation(title: string): Promise<Conversation>;
  addMessage(conversationId: string, role: "user" | "assistant", content: string): Promise<Message>;
  deleteConversation(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private conversations: Map<string, Conversation>;

  constructor() {
    this.conversations = new Map();
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }

  async getAllConversations(): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );
  }

  async createConversation(title: string): Promise<Conversation> {
    const id = randomUUID();
    const conversation: Conversation = {
      id,
      title,
      messages: [],
      createdAt: Date.now(),
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async addMessage(
    conversationId: string,
    role: "user" | "assistant",
    content: string
  ): Promise<Message> {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    const message: Message = {
      id: randomUUID(),
      role,
      content,
      timestamp: Date.now(),
    };
    conversation.messages.push(message);
    return message;
  }

  async deleteConversation(id: string): Promise<void> {
    this.conversations.delete(id);
  }
}

export const storage = new MemStorage();
