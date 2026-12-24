import { table, text, integer } from "sdk/db";

// одна строка на пару чат+юзер; key = "<chatId>:<userId>"
export const sral = table("sral", {
  key: text("key").primaryKey(),
  chatId: integer("chat_id").notNull(),
  userId: integer("user_id").notNull(),
  name: text("name"),
  count: integer("count").notNull().default(0),
});
