import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { users, projects, posts } from "@/../drizzle/schema";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";

async function getUserByUsername(username: string, requesterId?: string) {
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      githubUsername: users.githubUsername,
      githubAccessToken: users.githubAccessToken,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  // Only return GitHub access token info if this is the user's own profile
  if (user && user.id !== requesterId) {
    return {
      ...user,
      githubAccessToken: null, // Don't expose token to other users
    };
  }

  return user;
}

async function getUserStats(userId: string) {
  const { sql } = await import("drizzle-orm");
  const { follows, posts, stars } = await import("@/../drizzle/schema");
  
  // Get follower count
  const [followerCountResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(follows)
    .where(
      sql`${follows.followingType} = 'user' AND ${follows.followingId} = ${userId}`,
    );

  // Get following count
  const [followingCountResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(follows)
    .where(eq(follows.followerId, userId));

  // Get total posts count
  const [postsCountResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(posts)
    .where(eq(posts.authorId, userId));

  // Get total stars received
  const [starsReceivedResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stars)
    .where(
      sql`${stars.starredType} = 'post' AND ${stars.starredId} IN (SELECT id FROM ${posts} WHERE ${posts.authorId} = ${userId})`,
    );

  return {
    followerCount: followerCountResult?.count || 0,
    followingCount: followingCountResult?.count || 0,
    postsCount: postsCountResult?.count || 0,
    starsReceived: starsReceivedResult?.count || 0,
  };
}

async function getUserProjects(userId: string) {
  return await db
    .select({
      id: projects.id,
      repoName: projects.repoName,
      repoDescription: projects.repoDescription,
      primaryLanguage: projects.primaryLanguage,
      githubRepoUrl: projects.githubRepoUrl,
      isActive: projects.isActive,
      lastCommitAt: projects.lastCommitAt,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(projects.createdAt);
}

async function getUserPosts(userId: string, limit = 10) {
  return await db
    .select({
      id: posts.id,
      content: posts.content,
      postType: posts.postType,
      isAutomated: posts.isAutomated,
      createdAt: posts.createdAt,
      projectId: posts.projectId,
    })
    .from(posts)
    .where(eq(posts.authorId, userId))
    .orderBy(posts.createdAt)
    .limit(limit);
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await auth();
  const user = await getUserByUsername(username, session?.user?.id);

  if (!user) {
    notFound();
  }

  const isOwnProfile = session?.user?.id === user.id;

  // Fetch user's stats, projects and posts
  const [userStats, userProjects, userPosts] = await Promise.all([
    getUserStats(user.id),
    getUserProjects(user.id),
    getUserPosts(user.id),
  ]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <ProfileHeader
        user={{
          ...user,
          ...userStats,
        }}
        isOwnProfile={isOwnProfile}
      />

      <ProfileTabs
        userId={user.id}
        projects={userProjects}
        posts={userPosts}
        isOwnProfile={isOwnProfile}
        githubConnected={!!user.githubAccessToken}
        githubUsername={user.githubUsername}
      />
    </div>
  );
}
