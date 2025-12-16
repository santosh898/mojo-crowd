import { eq, and, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { projects, users, follows, stars, posts } from "@/../drizzle/schema";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { linkRepository, parseGitHubUrl, validateGitHubConfig } from "@/lib/github";

const createProjectSchema = z.object({
  githubRepoUrl: z.string().url("Invalid repository URL"),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { githubRepoUrl } = createProjectSchema.parse(body);

    // Validate GitHub configuration
    const { isValid, missingVars } = validateGitHubConfig();
    if (!isValid) {
      return NextResponse.json(
        { 
          error: "GitHub integration is not properly configured", 
          details: `Missing environment variables: ${missingVars.join(', ')}` 
        },
        { status: 500 }
      );
    }

    // Get user's GitHub access token
    const [user] = await db
      .select({
        id: users.id,
        githubAccessToken: users.githubAccessToken,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!user?.githubAccessToken) {
      return NextResponse.json(
        { error: "GitHub account not connected. Please sign in with GitHub." },
        { status: 400 }
      );
    }

    // Check if repository is already linked
    const [existingProject] = await db
      .select()
      .from(projects)
      .where(eq(projects.githubRepoUrl, githubRepoUrl))
      .limit(1);

    if (existingProject) {
      return NextResponse.json(
        { error: "Repository is already linked to an account" },
        { status: 409 }
      );
    }

    try {
      // Link repository and register webhook
      const { repository, webhook } = await linkRepository(
        session.user.id,
        githubRepoUrl,
        user.githubAccessToken
      );

      // Create project record
      const [newProject] = await db
        .insert(projects)
        .values({
          userId: session.user.id,
          githubRepoUrl: githubRepoUrl,
          repoName: repository.name,
          repoDescription: repository.description,
          primaryLanguage: repository.language,
          lastCommitAt: new Date(repository.pushed_at),
          webhookId: webhook.id.toString(),
        })
        .returning();

      // Create a post announcing the new project
      const postContent = `🚀 Just linked my project "${repository.name}" to Mojo Crowd!${
        repository.description ? `\n\n${repository.description}` : ""
      }${
        repository.language ? `\n\n#${repository.language}` : ""
      }\n\nCheck it out: ${githubRepoUrl}`;

      await db.insert(posts).values({
        authorId: session.user.id,
        projectId: newProject.id,
        content: postContent,
        postType: "user",
        isAutomated: false,
      });

      // Return project with additional metadata
      const projectWithMetadata = {
        ...newProject,
        stargazersCount: repository.stargazers_count,
        forksCount: repository.forks_count,
        openIssuesCount: repository.open_issues_count,
        followerCount: 0, // New project has no followers yet
        starCount: 0, // New project has no stars yet
      };

      return NextResponse.json(projectWithMetadata, { status: 201 });
    } catch (error) {
      console.error("Error linking repository:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("admin access")) {
          return NextResponse.json(
            { error: "You must have admin access to link this repository" },
            { status: 403 }
          );
        }
        if (error.message.includes("not found")) {
          return NextResponse.json(
            { error: "Repository not found or not accessible" },
            { status: 404 }
          );
        }
        if (error.message.includes("Invalid GitHub URL")) {
          return NextResponse.json(
            { error: "Invalid GitHub repository URL format" },
            { status: 400 }
          );
        }
      }

      return NextResponse.json(
        { error: "Failed to link repository. Please check the URL and your permissions." },
        { status: 400 }
      );
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error creating project:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}