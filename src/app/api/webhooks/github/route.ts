import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { verifyWebhookSignature, getWebhookSecret } from "@/lib/github";

export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: "GitHub webhook endpoint is ready",
    timestamp: new Date().toISOString(),
    url: request.url
  });
}

export async function POST(request: NextRequest) {
  console.log("GitHub webhook POST received:", {
    url: request.url,
    method: request.method,
    userAgent: request.headers.get("user-agent"),
    contentType: request.headers.get("content-type")
  });

  try {
    // Get the raw body for signature verification
    const body = await request.text();
    const headersList = await headers();
    
    // Get GitHub signature
    const signature = headersList.get("x-hub-signature-256");
    if (!signature) {
      console.error("Missing GitHub webhook signature");
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 401 }
      );
    }

    // Verify webhook signature
    const webhookSecret = getWebhookSecret();
    const isValid = verifyWebhookSignature(body, signature, webhookSecret);
    
    if (!isValid) {
      console.error("Invalid GitHub webhook signature");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    // Parse the JSON payload
    const payload = JSON.parse(body);
    const eventType = headersList.get("x-github-event");

    console.log(`Received GitHub webhook: ${eventType}`, {
      action: payload.action,
      repository: payload.repository?.full_name,
    });

    // Handle different event types
    switch (eventType) {
      case "release":
        if (payload.action === "published") {
          await handleReleaseEvent(payload);
        }
        break;
        
      case "pull_request":
        if (payload.action === "closed" && payload.pull_request.merged) {
          await handlePullRequestEvent(payload);
        }
        break;
        
      case "ping":
        console.log("GitHub webhook ping received:", {
          repository: payload.repository?.full_name,
          hookId: payload.hook?.id,
          zen: payload.zen, // GitHub's zen message
        });
        break;
        
      default:
        console.log(`Unhandled GitHub event: ${eventType}`);
    }

    return NextResponse.json({ message: "Webhook processed successfully" });
  } catch (error) {
    console.error("Error processing GitHub webhook:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function handleReleaseEvent(payload: any) {
  console.log("Processing release event:", {
    repository: payload.repository.full_name,
    release: payload.release.tag_name,
    name: payload.release.name,
  });

  // TODO: Implement release event processing
  // This will be implemented in a later task (automated post generation)
  // For now, just log the event
}

async function handlePullRequestEvent(payload: any) {
  console.log("Processing merged PR event:", {
    repository: payload.repository.full_name,
    pr: payload.pull_request.number,
    title: payload.pull_request.title,
  });

  // TODO: Implement PR event processing
  // This will be implemented in a later task (automated post generation)
  // For now, just log the event
}