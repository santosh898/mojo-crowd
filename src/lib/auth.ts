import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import { z } from "zod";
import { users } from "@/../drizzle/schema";
import { db } from "@/lib/db";

// Extend the built-in session types
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
    } & DefaultSession["user"];
  }

  interface User {
    username: string;
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      authorization: {
        params: {
          scope: "read:user user:email repo",
        },
      },
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        try {
          const { email, password } = credentialsSchema.parse(credentials);

          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

          if (!user || !user.passwordHash) {
            return null;
          }

          const isValidPassword = await bcrypt.compare(
            password,
            user.passwordHash,
          );

          if (!isValidPassword) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.username,
            username: user.username,
            image: user.avatarUrl,
          };
        } catch (error) {
          console.error("Auth error:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
      }

      // Store GitHub access token when user signs in with GitHub
      if (account?.provider === "github" && account.access_token) {
        token.githubAccessToken = account.access_token;

        // Update user record with GitHub info
        if (user?.id) {
          await db
            .update(users)
            .set({
              githubAccessToken: account.access_token,
              githubUsername: profile?.login as string,
            })
            .where(eq(users.id, user.id));
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
      }
      return session;
    },
    async signIn({ user, account, profile }) {
      // Handle GitHub OAuth sign in
      if (account?.provider === "github") {
        const email = user.email;
        const githubUsername = profile?.login as string;

        if (!email) {
          return false;
        }

        // Check if user exists
        const [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!existingUser) {
          // Create new user
          const [newUser] = await db
            .insert(users)
            .values({
              email,
              username: githubUsername,
              githubUsername,
              avatarUrl: user.image,
              githubAccessToken: account.access_token,
            })
            .returning();

          user.id = newUser.id;
          user.username = newUser.username;
        } else {
          // Update existing user with GitHub info
          await db
            .update(users)
            .set({
              githubAccessToken: account.access_token,
              githubUsername,
              avatarUrl: user.image || existingUser.avatarUrl,
            })
            .where(eq(users.id, existingUser.id));

          user.id = existingUser.id;
          user.username = existingUser.username;
        }
      }

      return true;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
});
