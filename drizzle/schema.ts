import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  json,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Enums
export const postTypeEnum = pgEnum("post_type", [
  "user",
  "feature_request",
  "automated_release",
  "automated_pr",
]);
export const followingTypeEnum = pgEnum("following_type", ["user", "project"]);
export const starredTypeEnum = pgEnum("starred_type", ["post", "project"]);
export const featureRequestStatusEnum = pgEnum("feature_request_status", [
  "acknowledged",
  "planned",
  "completed",
]);

// Tables
export const users = pgTable(
  "users",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    username: text("username").notNull().unique(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash"),
    bio: text("bio"),
    avatarUrl: text("avatar_url"),
    githubUsername: text("github_username"),
    githubAccessToken: text("github_access_token"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    usernameIdx: index("username_idx").on(table.username),
    emailIdx: index("email_idx").on(table.email),
  }),
);

export const projects = pgTable(
  "projects",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    githubRepoUrl: text("github_repo_url").notNull().unique(),
    repoName: text("repo_name").notNull(),
    repoDescription: text("repo_description"),
    primaryLanguage: text("primary_language"),
    isActive: boolean("is_active").default(true).notNull(),
    lastCommitAt: timestamp("last_commit_at"),
    webhookId: text("webhook_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    userIdIdx: index("project_user_id_idx").on(table.userId),
    isActiveIdx: index("project_is_active_idx").on(table.isActive),
  }),
);

export const posts = pgTable(
  "posts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    content: text("content").notNull(),
    postType: postTypeEnum("post_type").notNull(),
    isAutomated: boolean("is_automated").default(false).notNull(),
    metadata: json("metadata").$type<Record<string, unknown>>(),
    parentPostId: text("parent_post_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    authorIdIdx: index("post_author_id_idx").on(table.authorId),
    projectIdIdx: index("post_project_id_idx").on(table.projectId),
    createdAtIdx: index("post_created_at_idx").on(table.createdAt),
    postTypeIdx: index("post_type_idx").on(table.postType),
    parentPostIdFk: index("post_parent_post_id_fk").on(table.parentPostId),
  }),
);

export const follows = pgTable(
  "follows",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    followerId: text("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingType: followingTypeEnum("following_type").notNull(),
    followingId: text("following_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    followerIdIdx: index("follow_follower_id_idx").on(table.followerId),
    followingIdIdx: index("follow_following_id_idx").on(table.followingId),
    uniqueFollow: uniqueIndex("unique_follow").on(
      table.followerId,
      table.followingType,
      table.followingId,
    ),
  }),
);

export const stars = pgTable(
  "stars",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    starredType: starredTypeEnum("starred_type").notNull(),
    starredId: text("starred_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("star_user_id_idx").on(table.userId),
    starredIdIdx: index("star_starred_id_idx").on(table.starredId),
    uniqueStar: uniqueIndex("unique_star").on(
      table.userId,
      table.starredType,
      table.starredId,
    ),
  }),
);

export const featureRequestStatuses = pgTable(
  "feature_request_statuses",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    postId: text("post_id")
      .notNull()
      .unique()
      .references(() => posts.id, { onDelete: "cascade" }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    status: featureRequestStatusEnum("status").notNull(),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    projectIdIdx: index("feature_request_project_id_idx").on(table.projectId),
    statusIdx: index("feature_request_status_idx").on(table.status),
  }),
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  posts: many(posts),
  followersAsFollower: many(follows),
  stars: many(stars),
  featureRequestStatusUpdates: many(featureRequestStatuses),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  posts: many(posts),
  followers: many(follows),
  stars: many(stars),
  featureRequestStatuses: many(featureRequestStatuses),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [posts.projectId],
    references: [projects.id],
  }),
  parent: one(posts, {
    fields: [posts.parentPostId],
    references: [posts.id],
  }),
  replies: many(posts),
  stars: many(stars),
  featureRequestStatus: one(featureRequestStatuses),
}));

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
  }),
}));

export const starsRelations = relations(stars, ({ one }) => ({
  user: one(users, {
    fields: [stars.userId],
    references: [users.id],
  }),
}));

export const featureRequestStatusesRelations = relations(
  featureRequestStatuses,
  ({ one }) => ({
    post: one(posts, {
      fields: [featureRequestStatuses.postId],
      references: [posts.id],
    }),
    project: one(projects, {
      fields: [featureRequestStatuses.projectId],
      references: [projects.id],
    }),
    updater: one(users, {
      fields: [featureRequestStatuses.updatedBy],
      references: [users.id],
    }),
  }),
);
