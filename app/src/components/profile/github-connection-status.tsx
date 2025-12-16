"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface GitHubConnectionStatusProps {
  isConnected: boolean;
  githubUsername?: string | null;
}

export function GitHubConnectionStatus({
  isConnected,
  githubUsername,
}: GitHubConnectionStatusProps) {
  const handleConnectGitHub = () => {
    const currentUrl = window.location.pathname;
    window.location.href = `/api/auth/connect-github?callbackUrl=${encodeURIComponent(currentUrl)}`;
  };

  if (isConnected) {
    return (
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium">GitHub Connected</p>
                {githubUsername && (
                  <p className="text-sm text-muted-foreground">
                    Connected as @{githubUsername}
                  </p>
                )}
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              ✓ Ready to link repositories
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-6 border-orange-200 dark:border-orange-800">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <div>
              <p className="font-medium">GitHub Not Connected</p>
              <p className="text-sm text-muted-foreground">
                Connect your GitHub account to link repositories
              </p>
            </div>
          </div>
          <Button onClick={handleConnectGitHub} size="sm">
            Connect GitHub
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}