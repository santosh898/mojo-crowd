import { eq, and, desc, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { users, projects, follows } from "@/../drizzle/schema";
import { db } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const page = Number.parseInt(searchParams.get("page") || "1", 10);
    const limit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const type = searchParams.get("type"); // 'user', 'project', or null for all
    const offset = (page - 1) * limit;

    // Verify user exists
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Build where clause based on type filter
    const baseClause = eq(follows.followerId, id);
    const whereClause =
      type === "user"
        ? and(baseClause, eq(follows.followingType, "user"))
        : type === "project"
          ? and(baseClause, eq(follows.followingType, "project"))
          : baseClause;

    // Get all follows with type
    const followRecords = await db
      .select({
        id: follows.id,
        followingType: follows.followingType,
        followingId: follows.followingId,
        createdAt: follows.createdAt,
      })
      .from(follows)
      .where(whereClause)
      .orderBy(desc(follows.createdAt))
      .limit(limit)
      .offset(offset);

    // Separate user and project IDs
    const userIds = followRecords
      .filter((f) => f.followingType === "user")
      .map((f) => f.followingId);
    const projectIds = followRecords
      .filter((f) => f.followingType === "project")
      .map((f) => f.followingId);

    // Fetch user details
    const followedUsers =
      userIds.length > 0
        ? await db
            .select({
              id: users.id,
              username: users.username,
              bio: users.bio,
              avatarUrl: users.avatarUrl,
              githubUsername: users.githubUsername,
            })
            .from(users)
            .where(
              or(...userIds.map((userId) => eq(users.id, userId))),
            )
        : [];

    // Fetch project details
    const followedProjects =
      projectIds.length > 0
        ? await db
            .select({
              id: projects.id,
              repoName: projects.repoName,
              repoDescription: projects.repoDescription,
              primaryLanguage: projects.primaryLanguage,
              githubRepoUrl: projects.githubRepoUrl,
              isActive: projects.isActive,
            })
            .from(projects)
            .where(
              or(...projectIds.map((projectId) => eq(projects.id, projectId))),
            )
        : [];

    // Combine and format results
    const following = followRecords.map((follow) => {
      if (follow.followingType === "user") {
        const userDetails = followedUsers.find((u) => u.id === follow.followingId);
        return {
          type: "user" as const,
          followedAt: follow.createdAt,
          ...userDetails,
        };
      }
      const projectDetails = followedProjects.find(
        (p) => p.id === follow.followingId,
      );
      return {
        type: "project" as const,
        followedAt: follow.createdAt,
        ...projectDetails,
      };
    });

    return NextResponse.json({
      following,
      page,
      limit,
      hasMore: following.length === limit,
    });
  } catch (error) {
    console.error("Error fetching following:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
