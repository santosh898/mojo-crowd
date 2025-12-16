import { auth } from "@/lib/auth";
import { FeedPosts } from "@/components/feed/feed-posts";

export default async function FeedPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Welcome, {session?.user.username}!
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Discover what's happening in the open source community.
        </p>
      </div>

      <FeedPosts />
    </div>
  );
}
