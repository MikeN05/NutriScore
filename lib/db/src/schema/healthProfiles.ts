import { pgTable, text, integer, serial, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const healthProfilesTable = pgTable("health_profiles", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  height: real("height").notNull(),
  weight: real("weight").notNull(),
  healthConditions: text("health_conditions").array().notNull().default([]),
  allergies: text("allergies").array().notNull().default([]),
  dietaryPreferences: text("dietary_preferences").array().notNull().default([]),
  healthGoals: text("health_goals").array().notNull().default([]),
  activityLevel: text("activity_level").notNull(),
  medicalRestrictions: text("medical_restrictions").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHealthProfileSchema = createInsertSchema(healthProfilesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertHealthProfile = z.infer<typeof insertHealthProfileSchema>;
export type HealthProfile = typeof healthProfilesTable.$inferSelect;
