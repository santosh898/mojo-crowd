import { eq, and, desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { users, follows } from "@/../drizzle/schema";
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

    // Get followers (users who follow this user)
    const followers = await db
      .select({
        id: users.id,
        username: users.username,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
        githubUsername: users.githubUsername,
        followedAt: follows.createdAt,
      })
      .from(follows)
      .innerJoin(users, eq(follows.followerId, users.id))
      .where(
        and(
          eq(follows.followingType, "user"),
          eq(follows.followingId, id),
        ),
      )
      .orderBy(desc(follows.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      followers,
      page,
      limit,
      hasMore: followers.length === limit,
    });
  } catch (error) {
    console.error("Error fetching followers:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
