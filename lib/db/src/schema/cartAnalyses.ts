import { pgTable, text, integer, serial, timestamp, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { healthProfilesTable } from "./healthProfiles";

export const cartAnalysesTable = pgTable("cart_analyses", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").notNull().references(() => healthProfilesTable.id),
  supermarket: text("supermarket").notNull(),
  score: integer("score").notNull(),
  scoreLabel: text("score_label").notNull(),
  nutritionSummary: jsonb("nutrition_summary").notNull(),
  warnings: text("warnings").array().notNull().default([]),
  positives: text("positives").array().notNull().default([]),
  deficiencies: text("deficiencies").array().notNull().default([]),
  recommendations: jsonb("recommendations").notNull().default([]),
  items: jsonb("items").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCartAnalysisSchema = createInsertSchema(cartAnalysesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertCartAnalysis = z.infer<typeof insertCartAnalysisSchema>;
export type CartAnalysis = typeof cartAnalysesTable.$inferSelect;
