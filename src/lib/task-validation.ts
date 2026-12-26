import { z } from "zod";

export const listInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const itemInputSchema = z.object({
  text: z.string().trim().min(1).max(280),
});

export const itemUpdateSchema = z.object({
  text: z.string().trim().min(1).max(280).optional(),
  is_completed: z.boolean().optional(),
}).refine(
  (value) => value.text !== undefined
    || value.is_completed !== undefined,
  { message: "At least one field must be provided." },
);

export const clearCompletedInputSchema = z.object({
  itemIds: z.array(z.string().min(1)).min(1).max(500)
    .refine((ids) => new Set(ids).size === ids.length),
});
