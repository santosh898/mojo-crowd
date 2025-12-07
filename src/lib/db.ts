import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/../drizzle/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const client = postgres(connectionString);
export const db = drizzle(client, { schema });

// Inferred types
export type User = typeof schema.users.$inferSelect;
export type NewUser = typeof schema.users.$inferInsert;
export type Project = typeof schema.projects.$inferSelect;
export type NewProject = typeof schema.projects.$inferInsert;
export type Post = typeof schema.posts.$inferSelect;
export type NewPost = typeof schema.posts.$inferInsert;
export type Follow = typeof schema.follows.$inferSelect;
export type NewFollow = typeof schema.follows.$inferInsert;
export type Star = typeof schema.stars.$inferSelect;
export type NewStar = typeof schema.stars.$inferInsert;
export type FeatureRequestStatus =
  typeof schema.featureRequestStatuses.$inferSelect;
export type NewFeatureRequestStatus =
  typeof schema.featureRequestStatuses.$inferInsert;

// Extended types with relations
export type UserWithRelations = User & {
  projects: Project[];
  posts: Post[];
  followers: Follow[];
};

export type PostWithAuthor = Post & {
  author: User;
  project?: Project | null;
  stars: Star[];
  replies: Post[];
};

export type ProjectWithOwner = Project & {
  user: User;
  followers: Follow[];
  stars: Star[];
};
