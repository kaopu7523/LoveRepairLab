import { pgTable, serial, timestamp, text, varchar, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const blogPosts = pgTable(
	"blog_posts",
	{
		id: serial().primaryKey(),
		slug: varchar("slug", { length: 255 }).notNull().unique(),
		title: varchar("title", { length: 255 }).notNull(),
		summary: text("summary").notNull(),
		content: text("content").notNull(),
		coverEmoji: varchar("cover_emoji", { length: 10 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	},
	(table) => [
		index("blog_posts_slug_idx").on(table.slug),
		index("blog_posts_created_at_idx").on(table.createdAt),
	]
);

export const users = pgTable(
	"users",
	{
		id: serial().primaryKey(),
		username: varchar("username", { length: 50 }).notNull().unique(),
		password: varchar("password", { length: 255 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	},
	(table) => [
		index("users_username_idx").on(table.username),
	]
);
