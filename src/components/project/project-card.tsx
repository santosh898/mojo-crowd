"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ProjectCardProps {
  project: {
    id: string;
    repoName: string;
    repoDescription: string | null;
    primaryLanguage: string | null;
    githubRepoUrl: string;
    isActive: boolean;
    lastCommitAt: Date | null;
    createdAt: Date;
    followerCount?: number;
    starCount?: number;
    stargazersCount?: number;
    forksCount?: number;
  };
  isOwner?: boolean;
  showUnlinkButton?: boolean;
}

export function ProjectCard({ 
  project, 
  isOwner = false, 
  showUnlinkButton = false 
}: ProjectCardProps) {
  const router = useRouter();
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleUnlink = async () => {
    setIsUnlinking(true);
    
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to unlink repository");
      }

      router.refresh();
    } catch (error) {
      console.error("Error unlinking repository:", error);
      alert(error instanceof Error ? error.message : "Failed to unlink repository");
    } finally {
      setIsUnlinking(false);
      setShowConfirmDialog(false);
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "Never";
    return new Date(date).toLocaleDateString();
  };

  const getLanguageColor = (language: string | null) => {
    const colors: Record<string, string> = {
      JavaScript: "bg-yellow-500",
      TypeScript: "bg-blue-500",
      Python: "bg-green-500",
      Java: "bg-orange-500",
      "C++": "bg-purple-500",
      C: "bg-gray-600",
      Go: "bg-cyan-500",
      Rust: "bg-orange-600",
      Ruby: "bg-red-500",
      PHP: "bg-indigo-500",
    };
    return colors[language || ""] || "bg-gray-400";
  };

  return (
    <>
      <Card className="p-6 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Link 
                href={`/projects/${project.id}`}
                className="text-lg font-semibold hover:text-blue-600 dark:hover:text-blue-400"
              >
                {project.repoName}
              </Link>
              {!project.isActive && (
                <span className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded">
                  Inactive
                </span>
              )}
            </div>
            
            {project.repoDescription && (
              <p className="text-gray-600 dark:text-gray-300 text-sm mb-3">
                {project.repoDescription}
              </p>
            )}

            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              {project.primaryLanguage && (
                <div className="flex items-center gap-1">
                  <div 
                    className={`w-3 h-3 rounded-full ${getLanguageColor(project.primaryLanguage)}`}
                  />
                  {project.primaryLanguage}
                </div>
              )}
              
              <div className="flex items-center gap-4">
                {typeof project.stargazersCount === "number" && (
                  <span>⭐ {project.stargazersCount}</span>
                )}
                {typeof project.forksCount === "number" && (
                  <span>🍴 {project.forksCount}</span>
                )}
                {typeof project.followerCount === "number" && (
                  <span>👥 {project.followerCount} followers</span>
                )}
              </div>
            </div>

            <div className="mt-3 text-xs text-gray-400">
              Last commit: {formatDate(project.lastCommitAt)} • 
              Linked: {formatDate(project.createdAt)}
            </div>
          </div>

          {showUnlinkButton && isOwner && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowConfirmDialog(true)}
              disabled={isUnlinking}
              className="ml-4"
            >
              {isUnlinking ? "Unlinking..." : "Unlink"}
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between">
          <Link
            href={project.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            View on GitHub →
          </Link>
        </div>
      </Card>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div 
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowConfirmDialog(false)}
        >
          <div 
            className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-4">Unlink Repository</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to unlink <strong>{project.repoName}</strong>? 
              This will remove the webhook and stop automated posts. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                disabled={isUnlinking}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleUnlink}
                disabled={isUnlinking}
              >
                {isUnlinking ? "Unlinking..." : "Unlink Repository"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}