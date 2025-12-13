import { eq, and, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { projects, users, follows, stars, posts } from "@/../drizzle/schema";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { deleteWebhook, fetchRepositoryMetadata } from "@/lib/github";

const updateProjectSchema = z.object({
  repoDescription: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Fetch project with owner info
    const [project] = await db
      .select({
        id: projects.id,
        userId: projects.userId,
        githubRepoUrl: projects.githubRepoUrl,
        repoName: projects.repoName,
        repoDescription: projects.repoDescription,
        primaryLanguage: projects.primaryLanguage,
        isActive: projects.isActive,
        lastCommitAt: projects.lastCommitAt,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
        ownerUsername: users.username,
        ownerAvatarUrl: users.avatarUrl,
        ownerGithubUsername: users.githubUsername,
      })
      .from(projects)
      .innerJoin(users, eq(projects.userId, users.id))
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Get follower count
    const [followerCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(follows)
      .where(
        and(
          eq(follows.followingType, "project"),
          eq(follows.followingId, id)
        )
      );

    // Get star count
    const [starCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(stars)
      .where(
        and(
          eq(stars.starredType, "project"),
          eq(stars.starredId, id)
        )
      );

    // Get recent posts count (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [recentPostsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(posts)
      .where(
        and(
          eq(posts.projectId, id),
          sql`${posts.createdAt} >= ${thirtyDaysAgo}`
        )
      );

    // Try to get fresh GitHub data if user has access token
    let githubData = null;
    try {
      const session = await auth();
      if (session?.user?.id === project.userId) {
        const [user] = await db
          .select({ githubAccessToken: users.githubAccessToken })
          .from(users)
          .where(eq(users.id, session.user.id))
          .limit(1);

        if (user?.githubAccessToken) {
          const repoData = await fetchRepositoryMetadata(
            project.githubRepoUrl,
            user.githubAccessToken
          );
          githubData = {
            stargazersCount: repoData.stargazers_count,
            forksCount: repoData.forks_count,
            openIssuesCount: repoData.open_issues_count,
          };
        }
      }
    } catch (error) {
      // Ignore GitHub API errors for public view
      console.warn("Could not fetch fresh GitHub data:", error);
    }

    return NextResponse.json({
      ...project,
      followerCount: followerCountResult?.count || 0,
      starCount: starCountResult?.count || 0,
      recentPostsCount: recentPostsResult?.count || 0,
      ...githubData,
    });
  } catch (error) {
    console.error("Error fetching project:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const validatedData = updateProjectSchema.parse(body);

    // Check if user owns the project
    const [project] = await db
      .select({ userId: projects.userId })
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update project
    const [updatedProject] = await db
      .update(projects)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();

    if (!updatedProject) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json(updatedProject);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error updating project:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Get project with webhook info
    const [project] = await db
      .select({
        userId: projects.userId,
        githubRepoUrl: projects.githubRepoUrl,
        webhookId: projects.webhookId,
      })
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get user's GitHub access token
    const [user] = await db
      .select({ githubAccessToken: users.githubAccessToken })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    // Try to delete webhook from GitHub (best effort)
    if (user?.githubAccessToken && project.webhookId) {
      try {
        await deleteWebhook(
          user.githubAccessToken,
          project.githubRepoUrl,
          project.webhookId
        );
      } catch (error) {
        console.warn("Failed to delete webhook from GitHub:", error);
        // Continue with project deletion even if webhook deletion fails
      }
    }

    // Delete project (cascade will handle related records)
    await db.delete(projects).where(eq(projects.id, id));

    return NextResponse.json({ message: "Project unlinked successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}