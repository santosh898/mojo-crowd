import crypto from "crypto";
import { z } from "zod";

// GitHub API types
export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  pushed_at: string;
  created_at: string;
  updated_at: string;
  owner: {
    login: string;
    id: number;
    avatar_url: string;
  };
  permissions?: {
    admin: boolean;
    maintain: boolean;
    push: boolean;
    triage: boolean;
    pull: boolean;
  };
}

export interface GitHubWebhook {
  id: number;
  name: string;
  active: boolean;
  events: string[];
  config: {
    url: string;
    content_type: string;
    secret?: string;
    insecure_ssl: string;
  };
}

// Validation schemas
const repoUrlSchema = z.string().regex(
  /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/?$/,
  "Invalid GitHub repository URL format"
);

/**
 * Parse GitHub repository URL to extract owner and repo name
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } {
  const validated = repoUrlSchema.parse(url);
  const match = validated.match(/github\.com\/([^\/]+)\/([^\/]+)/);
  
  if (!match) {
    throw new Error("Invalid GitHub URL format");
  }

  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/, ""), // Remove .git suffix if present
  };
}

/**
 * Fetch repository metadata from GitHub API
 */
export async function fetchRepositoryMetadata(
  repoUrl: string,
  accessToken?: string
): Promise<GitHubRepository> {
  const { owner, repo } = parseGitHubUrl(repoUrl);
  
  const headers: Record<string, string> = {
    "Accept": "application/vnd.github.v3+json",
    "User-Agent": "Mojo-Crowd/1.0",
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers,
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Repository not found or not accessible");
    }
    if (response.status === 403) {
      throw new Error("Access forbidden - check repository permissions");
    }
    if (response.status === 401) {
      throw new Error("Invalid or expired GitHub token");
    }
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Validate that user has admin access to the repository
 */
export async function validateRepositoryAccess(
  accessToken: string,
  repoUrl: string
): Promise<boolean> {
  try {
    const repo = await fetchRepositoryMetadata(repoUrl, accessToken);
    
    // Check if user has admin permissions
    if (repo.permissions?.admin) {
      return true;
    }

    // If permissions are not included, try to fetch collaborator permissions
    const { owner, repo: repoName } = parseGitHubUrl(repoUrl);
    
    // Get authenticated user
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "Mojo-Crowd/1.0",
      },
    });

    if (!userResponse.ok) {
      throw new Error("Failed to get user information");
    }

    const user = await userResponse.json();
    
    // Check if user is the owner
    if (repo.owner.login === user.login) {
      return true;
    }

    // Check collaborator permissions
    const permissionResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repoName}/collaborators/${user.login}/permission`,
      {
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Accept": "application/vnd.github.v3+json",
          "User-Agent": "Mojo-Crowd/1.0",
        },
      }
    );

    if (permissionResponse.ok) {
      const permissionData = await permissionResponse.json();
      return permissionData.permission === "admin";
    }

    return false;
  } catch (error) {
    console.error("Error validating repository access:", error);
    return false;
  }
}

/**
 * Register a webhook with GitHub repository
 */
export async function registerWebhook(
  accessToken: string,
  repoUrl: string,
  webhookUrl: string,
  secret: string
): Promise<GitHubWebhook> {
  const { owner, repo } = parseGitHubUrl(repoUrl);

  const webhookConfig = {
    name: "web",
    active: true,
    events: ["release", "pull_request"],
    config: {
      url: webhookUrl,
      content_type: "json",
      secret: secret,
      insecure_ssl: "1", // Allow insecure SSL for ngrok
    },
  };

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/hooks`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "Mojo-Crowd/1.0",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(webhookConfig),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error("Webhook registration failed:", {
      status: response.status,
      statusText: response.statusText,
      errorData,
      webhookUrl,
      repoUrl
    });
    
    throw new Error(
      `Failed to register webhook: ${response.status} ${response.statusText}. ${
        errorData.message || JSON.stringify(errorData)
      }`
    );
  }

  return response.json();
}

/**
 * Delete a webhook from GitHub repository
 */
export async function deleteWebhook(
  accessToken: string,
  repoUrl: string,
  webhookId: string
): Promise<void> {
  const { owner, repo } = parseGitHubUrl(repoUrl);

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/hooks/${webhookId}`,
    {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "Mojo-Crowd/1.0",
      },
    }
  );

  if (!response.ok && response.status !== 404) {
    throw new Error(
      `Failed to delete webhook: ${response.status} ${response.statusText}`
    );
  }
}

/**
 * Verify GitHub webhook signature
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!signature || !signature.startsWith("sha256=")) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");

  const actualSignature = signature.slice(7); // Remove 'sha256=' prefix

  // Use timingSafeEqual to prevent timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature, "hex"),
    Buffer.from(actualSignature, "hex")
  );
}

/**
 * Get webhook secret from environment or generate one
 */
export function getWebhookSecret(): string {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("GITHUB_WEBHOOK_SECRET environment variable is required");
  }
  return secret;
}

/**
 * Validate GitHub OAuth configuration
 */
export function validateGitHubConfig(): { isValid: boolean; missingVars: string[] } {
  const requiredVars = [
    'GITHUB_ID',
    'GITHUB_SECRET', 
    'GITHUB_WEBHOOK_SECRET'
  ];
  
  // Check for webhook URL (either dedicated or fallback to NEXTAUTH_URL)
  const hasWebhookUrl = process.env.GITHUB_WEBHOOK_URL || process.env.NEXTAUTH_URL;
  if (!hasWebhookUrl) {
    requiredVars.push('GITHUB_WEBHOOK_URL or NEXTAUTH_URL');
  }
  
  const missingVars = requiredVars.filter(varName => !process.env[varName]);
  
  return {
    isValid: missingVars.length === 0,
    missingVars
  };
}

/**
 * Link a repository to a user account
 */
export async function linkRepository(
  userId: string,
  repoUrl: string,
  accessToken: string
): Promise<{
  repository: GitHubRepository;
  webhook: GitHubWebhook;
}> {
  // Validate repository access
  const hasAccess = await validateRepositoryAccess(accessToken, repoUrl);
  if (!hasAccess) {
    throw new Error("You must have admin access to link this repository");
  }

  // Fetch repository metadata
  const repository = await fetchRepositoryMetadata(repoUrl, accessToken);

  // Register webhook
  const baseUrl = process.env.GITHUB_WEBHOOK_URL || process.env.NEXTAUTH_URL;
  // Ensure no trailing slash on baseUrl and proper webhook path
  const cleanBaseUrl = baseUrl?.replace(/\/$/, '');
  const webhookUrl = `${cleanBaseUrl}/api/webhooks/github/`;
  const webhookSecret = getWebhookSecret();
  
  console.log("Registering webhook:", {
    repoUrl,
    baseUrl: process.env.GITHUB_WEBHOOK_URL || process.env.NEXTAUTH_URL,
    cleanBaseUrl,
    finalWebhookUrl: webhookUrl,
    events: ["release", "pull_request"]
  });

  const webhook = await registerWebhook(
    accessToken,
    repoUrl,
    webhookUrl,
    webhookSecret
  );

  console.log("Webhook registered successfully:", {
    id: webhook.id,
    url: webhook.config.url,
    events: webhook.events,
    active: webhook.active
  });

  return { repository, webhook };
}