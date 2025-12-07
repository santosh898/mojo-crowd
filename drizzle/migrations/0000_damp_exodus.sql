CREATE TYPE "public"."feature_request_status" AS ENUM('acknowledged', 'planned', 'completed');--> statement-breakpoint
CREATE TYPE "public"."following_type" AS ENUM('user', 'project');--> statement-breakpoint
CREATE TYPE "public"."post_type" AS ENUM('user', 'feature_request', 'automated_release', 'automated_pr');--> statement-breakpoint
CREATE TYPE "public"."starred_type" AS ENUM('post', 'project');--> statement-breakpoint
CREATE TABLE "feature_request_statuses" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"project_id" text NOT NULL,
	"status" "feature_request_status" NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "feature_request_statuses_post_id_unique" UNIQUE("post_id")
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" text PRIMARY KEY NOT NULL,
	"follower_id" text NOT NULL,
	"following_type" "following_type" NOT NULL,
	"following_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" text PRIMARY KEY NOT NULL,
	"author_id" text NOT NULL,
	"project_id" text,
	"content" text NOT NULL,
	"post_type" "post_type" NOT NULL,
	"is_automated" boolean DEFAULT false NOT NULL,
	"metadata" json,
	"parent_post_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"github_repo_url" text NOT NULL,
	"repo_name" text NOT NULL,
	"repo_description" text,
	"primary_language" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_commit_at" timestamp,
	"webhook_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "projects_github_repo_url_unique" UNIQUE("github_repo_url")
);
--> statement-breakpoint
CREATE TABLE "stars" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"starred_type" "starred_type" NOT NULL,
	"starred_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"bio" text,
	"avatar_url" text,
	"github_username" text,
	"github_access_token" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "feature_request_statuses" ADD CONSTRAINT "feature_request_statuses_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feature_request_statuses" ADD CONSTRAINT "feature_request_statuses_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feature_request_statuses" ADD CONSTRAINT "feature_request_statuses_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_users_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stars" ADD CONSTRAINT "stars_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feature_request_project_id_idx" ON "feature_request_statuses" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "feature_request_status_idx" ON "feature_request_statuses" USING btree ("status");--> statement-breakpoint
CREATE INDEX "follow_follower_id_idx" ON "follows" USING btree ("follower_id");--> statement-breakpoint
CREATE INDEX "follow_following_id_idx" ON "follows" USING btree ("following_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_follow" ON "follows" USING btree ("follower_id","following_type","following_id");--> statement-breakpoint
CREATE INDEX "post_author_id_idx" ON "posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "post_project_id_idx" ON "posts" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "post_created_at_idx" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "post_type_idx" ON "posts" USING btree ("post_type");--> statement-breakpoint
CREATE INDEX "post_parent_post_id_fk" ON "posts" USING btree ("parent_post_id");--> statement-breakpoint
CREATE INDEX "project_user_id_idx" ON "projects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "project_is_active_idx" ON "projects" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "star_user_id_idx" ON "stars" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "star_starred_id_idx" ON "stars" USING btree ("starred_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_star" ON "stars" USING btree ("user_id","starred_type","starred_id");--> statement-breakpoint
CREATE INDEX "username_idx" ON "users" USING btree ("username");--> statement-breakpoint
CREATE INDEX "email_idx" ON "users" USING btree ("email");