"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormField,
  FormLabel,
  FormDescription,
  FormMessage,
} from "@/components/ui/form";

interface LinkRepositoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function LinkRepositoryDialog({
  open,
  onOpenChange,
  onSuccess,
}: LinkRepositoryDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [needsGitHubConnection, setNeedsGitHubConnection] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ githubRepoUrl: repoUrl }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to link repository");
      }

      setRepoUrl("");
      onOpenChange(false);
      onSuccess?.();
      router.refresh();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An error occurred";
      
      // Check if the error is about GitHub connection
      if (errorMessage.includes("GitHub account not connected")) {
        setNeedsGitHubConnection(true);
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectGitHub = () => {
    // Redirect to GitHub OAuth with current page as callback
    const currentUrl = window.location.pathname;
    window.location.href = `/api/auth/connect-github?callbackUrl=${encodeURIComponent(currentUrl)}`;
  };

  const validateUrl = (url: string) => {
    const githubUrlPattern = /^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/?$/;
    return githubUrlPattern.test(url);
  };

  const isValidUrl = repoUrl === "" || validateUrl(repoUrl);

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={() => onOpenChange(false)}
    >
      <div 
        className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-6">Link GitHub Repository</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField>
            <FormLabel htmlFor="repoUrl">Repository URL</FormLabel>
            <Input
              id="repoUrl"
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              required
              aria-invalid={!isValidUrl}
            />
            <FormDescription>
              Enter the full GitHub repository URL. You must have admin access to the repository.
            </FormDescription>
            {!isValidUrl && (
              <FormMessage>
                Please enter a valid GitHub repository URL
              </FormMessage>
            )}
          </FormField>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
              What happens when you link a repository?
            </h3>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• We'll verify you have admin access</li>
              <li>• A webhook will be registered for release and PR events</li>
              <li>• Automated posts will be created for releases and merged PRs</li>
              <li>• Your followers will see updates in their feeds</li>
            </ul>
          </div>

          {error && (
            <div className="space-y-3">
              <FormMessage>{error}</FormMessage>
              {needsGitHubConnection && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                    Connect your GitHub account
                  </h3>
                  <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
                    To link repositories, you need to connect your GitHub account. This will allow us to verify your repository access and set up webhooks.
                  </p>
                  <Button
                    type="button"
                    onClick={handleConnectGitHub}
                    className="w-full"
                  >
                    Connect GitHub Account
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading || !repoUrl || !isValidUrl}
            >
              {isLoading ? "Linking..." : "Link Repository"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}