import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { posts, users, projects } from "@/../drizzle/schema";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);
    const offset = parseInt(searchParams.get("offset") || "0");

    // Fetch posts with author and project information
    const postsWithDetails = await db
      .select({
        id: posts.id,
        content: posts.content,
        postType: posts.postType,
        isAutomated: posts.isAutomated,
        createdAt: posts.createdAt,
        author: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        project: {
          id: projects.id,
          repoName: projects.repoName,
          githubRepoUrl: projects.githubRepoUrl,
        },
      })
      .from(posts)
      .innerJoin(users, eq(posts.authorId, users.id))
      .leftJoin(projects, eq(posts.projectId, projects.id))
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      posts: postsWithDetails,
      hasMore: postsWithDetails.length === limit,
    });
  } catch (error) {
    console.error("Error fetching posts:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}