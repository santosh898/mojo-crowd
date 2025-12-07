import { eq, and, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { users, projects, posts, follows, stars } from "@/../drizzle/schema";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

const updateUserSchema = z.object({
  username: z.string().min(1).max(50).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    // Fetch user with basic info
    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
        githubUsername: users.githubUsername,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get follower count
    const [followerCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(follows)
      .where(
        and(
          eq(follows.followingType, "user"),
          eq(follows.followingId, id),
        ),
      );

    // Get following count (both users and projects)
    const [followingCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(follows)
      .where(eq(follows.followerId, id));

    // Get total posts count
    const [postsCountResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(posts)
      .where(eq(posts.authorId, id));

    // Get total stars received on posts
    const [starsReceivedResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(stars)
      .where(
        and(
          eq(stars.starredType, "post"),
          sql`${stars.starredId} IN (SELECT id FROM ${posts} WHERE ${posts.authorId} = ${id})`,
        ),
      );

    return NextResponse.json({
      ...user,
      followerCount: followerCountResult?.count || 0,
      followingCount: followingCountResult?.count || 0,
      postsCount: postsCountResult?.count || 0,
      starsReceived: starsReceivedResult?.count || 0,
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if user is updating their own profile
    if (session.user.id !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);

    // Check if username is being changed and if it's already taken
    if (validatedData.username) {
      const [existingUser] = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.username, validatedData.username),
            sql`${users.id} != ${id}`,
          ),
        )
        .limit(1);

      if (existingUser) {
        return NextResponse.json(
          { error: "Username already taken" },
          { status: 409 },
        );
      }
    }

    // Update user
    const [updatedUser] = await db
      .update(users)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        username: users.username,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
        githubUsername: users.githubUsername,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(updatedUser);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 },
      );
    }

    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
