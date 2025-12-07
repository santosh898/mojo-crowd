"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EditProfileDialog } from "./edit-profile-dialog";

interface ProfileHeaderProps {
  user: {
    id: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    githubUsername: string | null;
    createdAt: Date;
    followerCount: number;
    followingCount: number;
    postsCount: number;
    starsReceived: number;
  };
  isOwnProfile: boolean;
}

export function ProfileHeader({ user, isOwnProfile }: ProfileHeaderProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const getInitials = (username: string) => {
    return username.slice(0, 2).toUpperCase();
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  return (
    <>
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={user.avatarUrl || undefined} alt={user.username} />
              <AvatarFallback>{getInitials(user.username)}</AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold">{user.username}</h1>
                  {user.githubUsername && (
                    <a
                      href={`https://github.com/${user.githubUsername}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-muted-foreground hover:underline"
                    >
                      @{user.githubUsername}
                    </a>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">
                    Joined {formatDate(user.createdAt)}
                  </p>
                </div>

                {isOwnProfile && (
                  <Button onClick={() => setIsEditDialogOpen(true)}>
                    Edit Profile
                  </Button>
                )}
              </div>

              {user.bio && (
                <p className="mt-4 text-muted-foreground">{user.bio}</p>
              )}

              <div className="flex gap-6 mt-4">
                <div>
                  <span className="font-bold">{user.followerCount}</span>
                  <span className="text-muted-foreground ml-1">Followers</span>
                </div>
                <div>
                  <span className="font-bold">{user.followingCount}</span>
                  <span className="text-muted-foreground ml-1">Following</span>
                </div>
                <div>
                  <span className="font-bold">{user.postsCount}</span>
                  <span className="text-muted-foreground ml-1">Posts</span>
                </div>
                <div>
                  <span className="font-bold">{user.starsReceived}</span>
                  <span className="text-muted-foreground ml-1">Stars</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {isOwnProfile && (
        <EditProfileDialog
          user={user}
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
        />
      )}
    </>
  );
}
