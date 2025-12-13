"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "./project-card";
import { LinkRepositoryDialog } from "./link-repository-dialog";

interface Project {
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
}

interface ProjectListProps {
  projects: Project[];
  isOwner?: boolean;
  showLinkButton?: boolean;
  emptyMessage?: string;
}

export function ProjectList({ 
  projects, 
  isOwner = false, 
  showLinkButton = false,
  emptyMessage = "No projects found."
}: ProjectListProps) {
  const [showLinkDialog, setShowLinkDialog] = useState(false);

  return (
    <div className="space-y-6">
      {showLinkButton && (
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Linked Repositories</h2>
          <Button onClick={() => setShowLinkDialog(true)}>
            Link Repository
          </Button>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-500 dark:text-gray-400 mb-4">
            {emptyMessage}
          </div>
          {showLinkButton && (
            <Button onClick={() => setShowLinkDialog(true)}>
              Link Your First Repository
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isOwner={isOwner}
              showUnlinkButton={isOwner}
            />
          ))}
        </div>
      )}

      <LinkRepositoryDialog
        open={showLinkDialog}
        onOpenChange={setShowLinkDialog}
        onSuccess={() => {
          // The router.refresh() in the dialog will handle the update
        }}
      />
    </div>
  );
}