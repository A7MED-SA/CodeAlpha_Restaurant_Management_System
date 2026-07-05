import { z } from "zod";

export const dateRangeSchema = z.object({
  query: z.object({
    range: z.enum(["7d", "30d", "90d"]).default("7d"),
  }),
});

export const dateParamSchema = z.object({
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Use YYYY-MM-DD").optional(),
  }),
});

export const comparisonQuerySchema = z.object({
  query: z.object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Use YYYY-MM-DD"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format. Use YYYY-MM-DD"),
  }),
});
