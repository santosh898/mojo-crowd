import { auth } from "@/lib/auth";

export default async function FeedPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome, {session?.user.username}!
        </h1>
        <p className="mt-2 text-gray-600">
          Your personalized feed will appear here.
        </p>
      </div>

      <div className="rounded-lg bg-white p-6 shadow">
        <p className="text-gray-500">
          Feed functionality coming soon. This is a protected page - you can
          only see this because you're logged in.
        </p>
      </div>
    </div>
  );
}
