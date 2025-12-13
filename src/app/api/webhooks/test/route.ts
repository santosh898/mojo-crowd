import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: "Webhook endpoint is reachable!",
    timestamp: new Date().toISOString(),
    url: request.url,
    headers: Object.fromEntries(request.headers.entries())
  });
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  
  return NextResponse.json({
    message: "Webhook test POST received!",
    timestamp: new Date().toISOString(),
    bodyLength: body.length,
    contentType: request.headers.get("content-type"),
    userAgent: request.headers.get("user-agent")
  });
}