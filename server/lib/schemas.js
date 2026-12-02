// =============================================================
// lib/schemas.js — zod schemas for request bodies
// -------------------------------------------------------------
// Used by: routes/* together with validateBody() from middleware/validate.js
// =============================================================
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

// Chat history sent by the frontend (stateless API: the client keeps history).
export const messagesSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(40)
    .refine((list) => list[list.length - 1].role === 'user', 'The last message must be from the user.'),
});

export const ragSchema = z.object({
  question: z.string().trim().min(2).max(1000),
});
