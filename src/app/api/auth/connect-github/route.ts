import { NextRequest, NextResponse } from "next/server";
import { auth, signIn } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get the callback URL from query params
    const { searchParams } = new URL(request.url);
    const callbackUrl = searchParams.get("callbackUrl") || "/profile";

    // Redirect to GitHub OAuth with a special parameter to indicate account linking
    const githubAuthUrl = new URL("/api/auth/signin/github", request.url);
    githubAuthUrl.searchParams.set("callbackUrl", callbackUrl);
    githubAuthUrl.searchParams.set("linkAccount", "true");

    return NextResponse.redirect(githubAuthUrl);
  } catch (error) {
    console.error("Error initiating GitHub connection:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}