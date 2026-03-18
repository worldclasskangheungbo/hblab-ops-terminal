import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const channelsTable = pgTable("channels", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  hex: text("hex").notNull().default("#ff4060"),
});

export const insertChannelSchema = createInsertSchema(channelsTable).omit({ id: true });
export type InsertChannel = z.infer<typeof insertChannelSchema>;
export type Channel = typeof channelsTable.$inferSelect;

export const itemsTable = pgTable("items", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  channel: integer("channel").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull().default("18:00"),
  status: text("status").notNull().default("plan"),
  osmu: text("osmu").notNull().default("longform"),
  memo: text("memo").notNull().default(""),
  ytId: text("yt_id"),
  ytUrl: text("yt_url"),
  osmuGenerated: boolean("osmu_generated").notNull().default(false),
  generatedMeta: jsonb("generated_meta"),
  generatedScript: text("generated_script"),
  thumbnailUrl: text("thumbnail_url"),
  checklist: jsonb("checklist"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertItemSchema = createInsertSchema(itemsTable).omit({ createdAt: true, updatedAt: true });
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Item = typeof itemsTable.$inferSelect;

export const settingsTable = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});

export type Setting = typeof settingsTable.$inferSelect;
