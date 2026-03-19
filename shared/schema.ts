import { z } from "zod";

// Message in a conversation
export const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  timestamp: z.number(),
});

export type Message = z.infer<typeof messageSchema>;

// A conversation thread
export const conversationSchema = z.object({
  id: z.string(),
  title: z.string(),
  messages: z.array(messageSchema),
  createdAt: z.number(),
});

export type Conversation = z.infer<typeof conversationSchema>;

// Request to ask a question
export const askQuestionSchema = z.object({
  question: z.string().min(1).max(2000),
  conversationId: z.string().optional(),
});

export type AskQuestion = z.infer<typeof askQuestionSchema>;
