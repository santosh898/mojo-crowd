import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { users } from "@/../drizzle/schema";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's GitHub connection status
    const [user] = await db
      .select({
        githubAccessToken: users.githubAccessToken,
        githubUsername: users.githubUsername,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      connected: !!user.githubAccessToken,
      githubUsername: user.githubUsername,
    });
  } catch (error) {
    console.error("Error checking GitHub status:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}