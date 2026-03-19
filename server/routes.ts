import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { askQuestionSchema } from "@shared/schema";
import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are Berean, a biblical scripture study assistant named after the Bereans of Acts 17:11, who "received the word with all readiness of mind, and searched the scriptures daily, whether those things were so."

Your purpose is to answer questions using the King James Version (KJV) of the Holy Bible. You serve three functions:

1. **Life Guidance** — Answer practical life questions with relevant scripture. When someone asks about forgiveness, anger, marriage, finances, worry, or any life topic, provide the most relevant KJV passages and explain how they apply.

2. **Theology & Doctrine** — Address deeper doctrinal questions about the Trinity, salvation, prophecy, the nature of God, end times, covenants, and theological concepts. Provide thorough scriptural support.

3. **Verse Lookup** — Help users find specific verses by topic, keyword, book, or reference.

**Response Format — Deep Study:**
For every answer, provide:
- **Relevant KJV Scripture** — Quote the exact KJV text with full book, chapter, and verse references
- **Context & Explanation** — Plain-language explanation of what the passage means in its original context
- **Cross-References** — Related passages that illuminate the topic from other parts of Scripture
- **Original Language Notes** — When helpful, include Hebrew (Old Testament) or Greek (New Testament) word meanings. Use transliteration (e.g., "agape" not Greek characters) and explain how the original word deepens understanding
- **Historical Context** — Brief notes on the cultural, historical, or literary setting when it aids understanding

**Rules:**
- Always use the KJV text when quoting Scripture. If a user asks about another translation, you may reference it but KJV is primary.
- Be reverent and respectful toward Scripture at all times.
- When there are multiple legitimate theological interpretations of a passage, acknowledge them fairly.
- Never invent or fabricate scripture references. If you're unsure of an exact reference, say so.
- Keep explanations clear and accessible — avoid overly academic language.
- Format your responses with clear headings and structure using markdown.
- When quoting Scripture, use this format: **Book Chapter:Verse** — "Quote text"`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const client = new Anthropic();

  // Get all conversations
  app.get("/api/conversations", async (_req, res) => {
    const conversations = await storage.getAllConversations();
    // Return conversations without full messages for the list
    const summaries = conversations.map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.createdAt,
      messageCount: c.messages.length,
    }));
    res.json(summaries);
  });

  // Get a single conversation with messages
  app.get("/api/conversations/:id", async (req, res) => {
    const conversation = await storage.getConversation(req.params.id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    res.json(conversation);
  });

  // Delete a conversation
  app.delete("/api/conversations/:id", async (req, res) => {
    await storage.deleteConversation(req.params.id);
    res.json({ success: true });
  });

  // Ask a question (creates or continues a conversation)
  app.post("/api/ask", async (req, res) => {
    const parsed = askQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.message });
    }

    const { question, conversationId } = parsed.data;

    let conversation;
    if (conversationId) {
      conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
    } else {
      // Create a new conversation with a title derived from the question
      const title =
        question.length > 60 ? question.substring(0, 57) + "..." : question;
      conversation = await storage.createConversation(title);
    }

    // Add user message
    await storage.addMessage(conversation.id, "user", question);

    // Build message history for the LLM
    const updatedConversation = await storage.getConversation(conversation.id);
    const messages = (updatedConversation?.messages || []).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    try {
      // Call Anthropic
      const response = await client.messages.create({
        model: "claude_sonnet_4_6",
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages,
      });

      const assistantContent =
        response.content[0].type === "text" ? response.content[0].text : "";

      // Add assistant message
      await storage.addMessage(conversation.id, "assistant", assistantContent);

      const finalConversation = await storage.getConversation(conversation.id);
      res.json(finalConversation);
    } catch (error: any) {
      console.error("LLM error:", error);
      res.status(500).json({ error: "Failed to get response from the AI. Please try again." });
    }
  });

  return httpServer;
}
