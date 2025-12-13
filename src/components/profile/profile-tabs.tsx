"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProjectList } from "@/components/project/project-list";
import { GitHubConnectionStatus } from "@/components/profile/github-connection-status";

interface Project {
  id: string;
  repoName: string;
  repoDescription: string | null;
  primaryLanguage: string | null;
  githubRepoUrl: string;
  isActive: boolean;
  lastCommitAt: Date | null;
  createdAt: Date;
}

interface Post {
  id: string;
  content: string;
  postType: "user" | "feature_request" | "automated_release" | "automated_pr";
  isAutomated: boolean;
  createdAt: Date;
  projectId: string | null;
}

interface ProfileTabsProps {
  userId: string;
  projects: Project[];
  posts: Post[];
  isOwnProfile: boolean;
  githubConnected?: boolean;
  githubUsername?: string | null;
}

type Tab = "posts" | "projects";

export function ProfileTabs({
  userId,
  projects,
  posts,
  isOwnProfile,
  githubConnected = false,
  githubUsername,
}: ProfileTabsProps) {
  const [activeTab, setActiveTab] = useState<Tab>("posts");

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getPostTypeLabel = (
    postType: Post["postType"],
    isAutomated: boolean,
  ) => {
    if (isAutomated) {
      return postType === "automated_release" ? "Release" : "PR Merged";
    }
    return postType === "feature_request" ? "Feature Request" : "Post";
  };

  return (
    <div>
      <div className="flex gap-2 mb-4 border-b">
        <button
          onClick={() => setActiveTab("posts")}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === "posts"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Posts ({posts.length})
        </button>
        <button
          onClick={() => setActiveTab("projects")}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === "projects"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Projects ({projects.length})
        </button>
      </div>

      {activeTab === "posts" && (
        <div className="space-y-4">
          {posts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No posts yet
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <Card key={post.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded">
                      {getPostTypeLabel(post.postType, post.isAutomated)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(post.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{post.content}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === "projects" && (
        <div>
          {isOwnProfile && (
            <GitHubConnectionStatus
              isConnected={githubConnected}
              githubUsername={githubUsername}
            />
          )}
          <ProjectList
            projects={projects}
            isOwner={isOwnProfile}
            showLinkButton={isOwnProfile && githubConnected}
            emptyMessage={
              isOwnProfile
                ? githubConnected
                  ? "You haven't linked any projects yet"
                  : "Connect your GitHub account to start linking repositories"
                : "No projects linked"
            }
          />
        </div>
      )}
    </div>
  );
}
