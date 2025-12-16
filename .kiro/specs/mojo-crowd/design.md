# Design Document: Mojo Crowd

## Overview

Mojo Crowd is a social networking platform for open source developers that combines Twitter-like interactions with GitHub integration. The system enables developers to follow projects and other developers, create posts including feature requests, and receive automated updates when repositories have new releases or merged pull requests.

The platform is built as a full-stack Next.js application leveraging modern React patterns, server components, and API routes. The architecture prioritizes real-time updates, scalability for social feeds, and reliable integration with GitHub's API.

## Technology Stack

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **UI Library**: React 18+ with Server and Client Components
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui or Radix UI
- **State Management**: React Context + Server State (React Query/SWR)
- **Forms**: React Hook Form with Zod validation

### Backend
- **Runtime**: Node.js with Next.js API Routes and Server Actions
- **Database ORM**: Drizzle ORM
- **Authentication**: NextAuth.js v5 (Auth.js)
- **Validation**: Zod for schema validation

### Database & Infrastructure
- **Database**: PostgreSQL (Vercel Postgres or Supabase)
- **Cache**: Redis (Vercel KV or Upstash)
- **File Storage**: Vercel Blob or AWS S3
- **Message Queue**: Vercel Queue or Upstash QStash
- **Hosting**: Vercel (recommended) or self-hosted

### External Services
- **GitHub API**: For OAuth, webhooks, and repository data
- **GitHub OAuth**: Via NextAuth.js GitHub provider

### Development Tools
- **Language**: TypeScript
- **Testing**: Vitest for unit tests, fast-check for property-based tests
- **Linting**: ESLint with Next.js config
- **Formatting**: Prettier
- **Git Hooks**: Husky + lint-staged

## Architecture

### High-Level Architecture

The system is built using Next.js 14+ with the App Router, leveraging both server and client components for optimal performance. The architecture includes:

1. **Next.js Application**: Full-stack framework providing both frontend UI and backend API routes
   - Server Components for initial page loads and SEO
   - Client Components for interactive features
   - API Routes for RESTful endpoints
   - Server Actions for form submissions and mutations
2. **GitHub Integration**: API routes handling OAuth flow, webhook endpoints, and GitHub API interactions
3. **Webhook Handler**: Receives real-time events from GitHub (releases, merged PRs) and creates automated posts
4. **Database**: PostgreSQL with Drizzle ORM for type-safe database access
5. **Cache Layer**: Redis for feed caching and session management
6. **Message Queue** (Optional): For asynchronous processing of webhook events if needed for high volume
7. **Authentication**: NextAuth.js for authentication with GitHub OAuth and credentials providers

**Note on GitHub Integration**: We don't actively monitor repositories. Instead, when users link repositories, we register webhooks with GitHub. GitHub then pushes events (releases, merged PRs) to our webhook endpoint in real-time, eliminating the need for polling or background monitoring.

### Component Interaction Flow

```mermaid
graph TB
    User[User Browser] --> NextJS[Next.js App]
    NextJS --> ServerComponents[Server Components]
    NextJS --> ClientComponents[Client Components]
    NextJS --> APIRoutes[API Routes]
    NextJS --> ServerActions[Server Actions]
    
    APIRoutes --> Drizzle[Drizzle ORM]
    ServerActions --> Drizzle
    Drizzle --> DB[(PostgreSQL)]
    
    APIRoutes --> Cache[(Redis Cache)]
    
    GitHub[GitHub] --> WebhookEndpoint[Webhook API Route]
    WebhookEndpoint --> EventProcessor[Event Processor]
    EventProcessor --> Drizzle
    EventProcessor --> Queue[Message Queue - Optional]
    
    NextJS --> NextAuth[NextAuth.js]
    NextAuth --> GitHub
    
    APIRoutes --> GitHubAPI[GitHub API]
    GitHubAPI --> GitHub
```

## Components and Interfaces

### 1. Next.js Application Structure

**Directory Structure:**
```
app/
├── (auth)/
│   ├── login/
│   └── register/
├── (main)/
│   ├── feed/
│   ├── profile/[username]/
│   ├── projects/[id]/
│   └── search/
├── api/
│   ├── auth/[...nextauth]/
│   ├── users/
│   ├── projects/
│   ├── posts/
│   ├── follows/
│   ├── stars/
│   └── webhooks/github/
├── layout.tsx
└── page.tsx

components/
├── ui/
├── feed/
├── post/
├── profile/
└── project/

lib/
├── db.ts
├── auth.ts
├── redis.ts
├── github.ts
├── github-events.ts
└── feed.ts

drizzle/
├── schema.ts
└── migrations/
```

**Key API Routes:**

```
POST   /api/auth/[...nextauth]     (NextAuth.js)
GET    /api/users/[id]
PUT    /api/users/[id]
GET    /api/users/[id]/followers
GET    /api/users/[id]/following

POST   /api/projects
GET    /api/projects/[id]
PUT    /api/projects/[id]
DELETE /api/projects/[id]
GET    /api/projects/search

POST   /api/posts
GET    /api/posts/[id]
DELETE /api/posts/[id]
GET    /api/feed
GET    /api/posts/[id]/replies

POST   /api/follows
DELETE /api/follows/[id]

POST   /api/stars
DELETE /api/stars/[id]

GET    /api/projects/[id]/feature-requests
PUT    /api/projects/[id]/feature-requests/[postId]/status

POST   /api/webhooks/github        (GitHub webhooks)
```

**Server Actions:**
```typescript
// app/actions/posts.ts
'use server'
export async function createPost(formData: FormData)
export async function deletePost(postId: string)

// app/actions/follows.ts
'use server'
export async function followUser(userId: string)
export async function unfollowUser(userId: string)

// app/actions/stars.ts
'use server'
export async function starPost(postId: string)
export async function unstarPost(postId: string)
```

### 2. GitHub Integration (lib/github.ts)

**Responsibilities:**
- Handle GitHub OAuth authentication via NextAuth.js
- Register and manage webhooks for linked repositories
- Validate repository ownership
- Fetch repository metadata

**Key Functions:**
```typescript
// lib/github.ts
export async function linkRepository(userId: string, repoUrl: string)
export async function validateRepositoryAccess(accessToken: string, repoUrl: string)
export async function fetchRepositoryMetadata(repoUrl: string)
export async function registerWebhook(repoUrl: string, accessToken: string)
export async function verifyWebhookSignature(payload: string, signature: string)

// app/api/webhooks/github/route.ts
export async function POST(request: Request)
```

**NextAuth.js Configuration:**
```typescript
// lib/auth.ts
import GitHubProvider from 'next-auth/providers/github'
import CredentialsProvider from 'next-auth/providers/credentials'

export const authOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
      authorization: { params: { scope: 'read:user user:email repo' } }
    }),
    CredentialsProvider({ /* ... */ })
  ],
  // ...
}
```

### 3. Automated Post Generation Service

**How It Works:**
GitHub provides webhooks that push events to our application in real-time. When a user links a repository, we register a webhook with GitHub that sends events to our `/api/webhooks/github` endpoint. No polling or active monitoring is needed - GitHub pushes events to us.

**GitHub Webhook Events We Subscribe To:**
- `release` - Triggered when a release is published
- `pull_request` - Triggered when a PR is opened, closed, merged, etc. (we filter for merged)

**Implementation:**
The webhook handler processes events synchronously or queues them for async processing:

```typescript
// app/api/webhooks/github/route.ts
export async function POST(request: Request) {
  // 1. Verify webhook signature
  // 2. Parse event type and payload
  // 3. Process event or queue for async processing
  // 4. Return 200 OK quickly to GitHub
}

// lib/github-events.ts
export async function processReleaseEvent(repoId: string, releaseData: any)
export async function processPullRequestEvent(repoId: string, prData: any)
export async function generateReleaseSummary(releaseNotes: string)
export async function distributePostToFollowers(postId: string)
```

**Webhook Registration Flow:**
1. User links repository via UI
2. Backend validates user has admin access to repo
3. Backend calls GitHub API to create webhook pointing to our endpoint
4. GitHub stores webhook and sends events when they occur
5. Our endpoint receives events and creates automated posts

### 4. Feed Service (lib/feed.ts)

**Responsibilities:**
- Generate personalized feeds efficiently
- Handle feed pagination
- Cache feed data for performance

**Key Functions:**
```typescript
// lib/feed.ts
export async function getFeed(userId: string, page: number, limit: number)
export async function invalidateFeedCache(userId: string)
export async function addPostToFollowerFeeds(postId: string, authorId: string)

// app/api/feed/route.ts
export async function GET(request: Request)
```

**Caching Strategy:**
- Use Redis to cache recent feed pages
- Cache key: `feed:${userId}:${page}`
- TTL: 5 minutes
- Invalidate on new follow/unfollow

## Data Models

### Drizzle Schema

```typescript
// drizzle/schema.ts
import { pgTable, text, timestamp, boolean, json, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { createId } from '@paralleldrive/cuid2'

// Enums
export const postTypeEnum = pgEnum('post_type', ['user', 'feature_request', 'automated_release', 'automated_pr'])
export const followingTypeEnum = pgEnum('following_type', ['user', 'project'])
export const starredTypeEnum = pgEnum('starred_type', ['post', 'project'])
export const featureRequestStatusEnum = pgEnum('feature_request_status', ['acknowledged', 'planned', 'completed'])

// Tables
export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  bio: text('bio'),
  avatarUrl: text('avatar_url'),
  githubUsername: text('github_username'),
  githubAccessToken: text('github_access_token'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  usernameIdx: index('username_idx').on(table.username),
  emailIdx: index('email_idx').on(table.email),
}))

export const projects = pgTable('projects', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  githubRepoUrl: text('github_repo_url').notNull().unique(),
  repoName: text('repo_name').notNull(),
  repoDescription: text('repo_description'),
  primaryLanguage: text('primary_language'),
  isActive: boolean('is_active').default(true).notNull(),
  lastCommitAt: timestamp('last_commit_at'),
  webhookId: text('webhook_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  userIdIdx: index('project_user_id_idx').on(table.userId),
  isActiveIdx: index('project_is_active_idx').on(table.isActive),
}))

export const posts = pgTable('posts', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: text('project_id').references(() => projects.id, { onDelete: 'set null' }),
  content: text('content').notNull(),
  postType: postTypeEnum('post_type').notNull(),
  isAutomated: boolean('is_automated').default(false).notNull(),
  metadata: json('metadata'),
  parentPostId: text('parent_post_id').references(() => posts.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  authorIdIdx: index('post_author_id_idx').on(table.authorId),
  projectIdIdx: index('post_project_id_idx').on(table.projectId),
  createdAtIdx: index('post_created_at_idx').on(table.createdAt),
  postTypeIdx: index('post_type_idx').on(table.postType),
}))

export const follows = pgTable('follows', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  followerId: text('follower_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  followingType: followingTypeEnum('following_type').notNull(),
  followingId: text('following_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  followerIdIdx: index('follow_follower_id_idx').on(table.followerId),
  followingIdIdx: index('follow_following_id_idx').on(table.followingId),
  uniqueFollow: uniqueIndex('unique_follow').on(table.followerId, table.followingType, table.followingId),
}))

export const stars = pgTable('stars', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  starredType: starredTypeEnum('starred_type').notNull(),
  starredId: text('starred_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('star_user_id_idx').on(table.userId),
  starredIdIdx: index('star_starred_id_idx').on(table.starredId),
  uniqueStar: uniqueIndex('unique_star').on(table.userId, table.starredType, table.starredId),
}))

export const featureRequestStatuses = pgTable('feature_request_statuses', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  postId: text('post_id').notNull().unique().references(() => posts.id, { onDelete: 'cascade' }),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  status: featureRequestStatusEnum('status').notNull(),
  updatedBy: text('updated_by').notNull().references(() => users.id, { onDelete: 'cascade' }),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  projectIdIdx: index('feature_request_project_id_idx').on(table.projectId),
  statusIdx: index('feature_request_status_idx').on(table.status),
}))

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  posts: many(posts),
  followersAsFollower: many(follows),
  stars: many(stars),
  featureRequestStatusUpdates: many(featureRequestStatuses),
}))

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  posts: many(posts),
  followers: many(follows),
  stars: many(stars),
  featureRequestStatuses: many(featureRequestStatuses),
}))

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [posts.projectId],
    references: [projects.id],
  }),
  parent: one(posts, {
    fields: [posts.parentPostId],
    references: [posts.id],
    relationName: 'replies',
  }),
  replies: many(posts, {
    relationName: 'replies',
  }),
  stars: many(stars),
  featureRequestStatus: one(featureRequestStatuses),
}))

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
  }),
}))

export const starsRelations = relations(stars, ({ one }) => ({
  user: one(users, {
    fields: [stars.userId],
    references: [users.id],
  }),
}))

export const featureRequestStatusesRelations = relations(featureRequestStatuses, ({ one }) => ({
  post: one(posts, {
    fields: [featureRequestStatuses.postId],
    references: [posts.id],
  }),
  project: one(projects, {
    fields: [featureRequestStatuses.projectId],
    references: [projects.id],
  }),
  updater: one(users, {
    fields: [featureRequestStatuses.updatedBy],
    references: [users.id],
  }),
}))
```

### TypeScript Types (Inferred by Drizzle)

```typescript
// lib/db.ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '@/drizzle/schema'

const connectionString = process.env.DATABASE_URL!
const client = postgres(connectionString)
export const db = drizzle(client, { schema })

// Inferred types
export type User = typeof schema.users.$inferSelect
export type NewUser = typeof schema.users.$inferInsert
export type Project = typeof schema.projects.$inferSelect
export type NewProject = typeof schema.projects.$inferInsert
export type Post = typeof schema.posts.$inferSelect
export type NewPost = typeof schema.posts.$inferInsert
export type Follow = typeof schema.follows.$inferSelect
export type NewFollow = typeof schema.follows.$inferInsert
export type Star = typeof schema.stars.$inferSelect
export type NewStar = typeof schema.stars.$inferInsert
export type FeatureRequestStatus = typeof schema.featureRequestStatuses.$inferSelect
export type NewFeatureRequestStatus = typeof schema.featureRequestStatuses.$inferInsert

// Extended types with relations
export type UserWithRelations = User & {
  projects: Project[]
  posts: Post[]
  followers: Follow[]
}

export type PostWithAuthor = Post & {
  author: User
  project?: Project | null
  stars: Star[]
  replies: Post[]
}

export type ProjectWithOwner = Project & {
  user: User
  followers: Follow[]
  stars: Star[]
}
```

### Database Schema Relationships

```mermaid
erDiagram
    User ||--o{ Project : owns
    User ||--o{ Post : creates
    User ||--o{ Follow : makes
    User ||--o{ Star : gives
    
    Project ||--o{ Post : references
    Project ||--o{ Follow : receives
    Project ||--o{ Star : receives
    Project ||--o{ FeatureRequestStatus : has
    
    Post ||--o{ Post : replies_to
    Post ||--o{ Star : receives
    Post ||--o{ FeatureRequestStatus : tracks
    
    Follow }o--|| User : follows_user
    Follow }o--|| Project : follows_project
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: User registration creates unique accounts
*For any* valid registration credentials, creating a user account should result in a new user with a unique identifier that differs from all existing users.
**Validates: Requirements 1.1**

### Property 2: Profile data persistence
*For any* user and valid profile data (username, bio, avatar), updating the profile should result in retrieving the same data when querying the user.
**Validates: Requirements 1.2**

### Property 3: Duplicate username rejection
*For any* existing user, attempting to register a new user with the same username should fail with an error.
**Validates: Requirements 1.3**

### Property 4: Authentication round-trip
*For any* registered user, logging in with their credentials should successfully authenticate and return their user information.
**Validates: Requirements 1.4**

### Property 5: Password validation enforcement
*For any* password that violates security requirements (too short, lacks complexity), registration should be rejected.
**Validates: Requirements 1.5**

### Property 6: Repository linking creates project
*For any* valid GitHub repository URL and authorized user, linking the repository should create a project record with verified access.
**Validates: Requirements 2.1**

### Property 7: Repository metadata completeness
*For any* successfully linked repository, the project record should contain name, description, and primary language fields populated from GitHub.
**Validates: Requirements 2.2**

### Property 8: Unauthorized repository rejection
*For any* repository where the user lacks admin access, attempting to link should fail with an authorization error.
**Validates: Requirements 2.3**

### Property 9: Linked projects appear in profile
*For any* user and their linked projects, querying the user's profile should return all linked projects.
**Validates: Requirements 2.4**

### Property 10: Multiple repository support
*For any* user, linking multiple repositories should result in all repositories being associated with that user's account.
**Validates: Requirements 2.5**

### Property 11: Follow relationship creation
*For any* user and target entity (user or project), creating a follow should result in a follow relationship that can be queried.
**Validates: Requirements 3.1**

### Property 12: Relationship count consistency
*For any* entity (user or project), the follower count should always equal the number of follow relationships targeting that entity, and the star count should equal the number of star records.
**Validates: Requirements 3.2, 6.1, 6.3**

### Property 13: Relationship round-trip idempotence
*For any* user and entity, following then unfollowing (or starring then unstarring) should restore the original state with no relationship remaining.
**Validates: Requirements 3.3, 6.2**

### Property 14: Feed composition and ordering
*For any* user's feed, all posts should come from followed users or projects, and should be ordered in reverse chronological order (newest first).
**Validates: Requirements 3.4, 8.1**

### Property 15: Duplicate relationship prevention
*For any* user and entity, attempting to follow (or star) twice should result in only one relationship record, demonstrating idempotence.
**Validates: Requirements 3.5, 6.5**

### Property 16: Post creation and storage
*For any* valid post content, creating a post should result in a stored post with a timestamp that can be retrieved.
**Validates: Requirements 4.1**

### Property 17: Feature request validation
*For any* feature request post without a project reference, creation should fail with a validation error.
**Validates: Requirements 4.2**

### Property 18: Post distribution to followers
*For any* user creating a post, the post should appear in the feeds of all users following that user.
**Validates: Requirements 4.3, 5.4**

### Property 19: Character limit enforcement
*For any* post content exceeding the character limit, post creation should be rejected with an error.
**Validates: Requirements 4.4**

### Property 20: Post content flexibility
*For any* post with text content and optional links, the post should be accepted and stored with all provided fields.
**Validates: Requirements 4.5**

### Property 21: Automated release post generation
*For any* linked repository publishing a release, an automated post should be created with the release information.
**Validates: Requirements 5.2**

### Property 22: Release post completeness
*For any* automated release post, it should contain release version, summary, and URL fields.
**Validates: Requirements 5.3**

### Property 23: Automated post identification
*For any* automated post, the isAutomated flag should be true, distinguishing it from user-created posts.
**Validates: Requirements 5.5**

### Property 24: Starred items retrieval
*For any* user and items they have starred, querying their starred items should return all and only those items.
**Validates: Requirements 6.4**

### Property 25: Search filtering accuracy
*For any* search query with filters (language, activity status, keywords), all returned projects should match the specified filters.
**Validates: Requirements 7.1**

### Property 26: Activity status classification
*For any* project, it should be classified as active if and only if it has commits within the last 90 days.
**Validates: Requirements 7.2, 7.3**

### Property 27: Project details completeness
*For any* project, viewing its details should return contributor count, star count, and recent activity data.
**Validates: Requirements 7.4**

### Property 28: Search result ranking
*For any* search results, projects should be ordered by a relevance score combining stars, followers, and recent activity.
**Validates: Requirements 7.5**

### Property 29: Feed pagination correctness
*For any* feed and pagination parameters (page, limit), the returned posts should be the correct subset without duplicates or omissions across pages.
**Validates: Requirements 8.3**

### Property 30: Post data completeness
*For any* post, retrieving it should return author information, timestamp, content, and interaction counts (stars, replies).
**Validates: Requirements 8.4, 8.5**

### Property 31: Maintainer notification on feature requests
*For any* feature request post referencing a project, the project maintainer should receive a notification.
**Validates: Requirements 9.1**

### Property 32: Feature request filtering
*For any* project, querying its feature requests should return all and only posts of type feature_request referencing that project.
**Validates: Requirements 9.2**

### Property 33: Threaded reply visibility
*For any* reply to a post, the reply should be linked to its parent and visible in the feeds of all followers of the original author.
**Validates: Requirements 9.3**

### Property 34: Engagement tracking accuracy
*For any* post, the tracked engagement metrics (star count, reply count) should match the actual number of stars and replies.
**Validates: Requirements 9.4**

### Property 35: Feature request status management
*For any* feature request post and maintainer status update, the status should be recorded and retrievable with the post.
**Validates: Requirements 9.5**

### Property 36: Profile data completeness
*For any* user or project profile, retrieving it should return all required fields including counts (followers, following, stars), bio/description, and recent activity.
**Validates: Requirements 10.1, 10.2, 10.5**

## Error Handling

### Authentication Errors
- Invalid credentials return 401 Unauthorized
- Expired tokens return 401 with refresh token flow
- Missing authentication returns 401

### Authorization Errors
- Insufficient permissions return 403 Forbidden
- Attempting to link repositories without admin access returns 403
- Modifying other users' data returns 403

### Validation Errors
- Invalid input data returns 400 Bad Request with detailed error messages
- Character limit violations return 400
- Missing required fields return 400
- Duplicate usernames return 409 Conflict

### GitHub Integration Errors
- GitHub API failures are retried with exponential backoff
- Webhook verification failures are logged and return 401
- Repository not found returns 404
- Rate limit exceeded returns 429 with retry-after header

### Database Errors
- Connection failures trigger circuit breaker pattern
- Transaction failures are rolled back
- Constraint violations return appropriate 400 or 409 errors

### Not Found Errors
- Non-existent resources return 404 Not Found
- Deleted resources return 410 Gone

## Testing Strategy

### Unit Testing

The system will use Vitest for unit testing (faster and better Next.js integration) with the following focus areas:

**Core Logic Tests:**
- User registration and authentication logic
- Password validation rules
- Post content validation (character limits, required fields)
- Feed generation algorithms
- Search and filtering logic
- Activity status classification (90-day rule)
- Ranking algorithms for search results

**Data Access Tests:**
- Repository pattern implementations
- Query correctness for complex joins (feeds, followers, stars)
- Pagination logic
- Transaction handling

**Integration Points:**
- GitHub OAuth flow
- Webhook signature verification
- GitHub API client error handling
- Message queue publishing and consuming

**Edge Cases:**
- Empty feeds for new users
- Users with no followers
- Projects with no activity
- Handling of deleted users/projects in relationships

### Property-Based Testing

The system will use fast-check (for TypeScript/JavaScript) for property-based testing. Each property-based test will:
- Run a minimum of 100 iterations to ensure thorough coverage
- Be tagged with a comment explicitly referencing the correctness property from this design document
- Use the format: `// Feature: mojo-crowd, Property {number}: {property_text}`

**Property Test Implementation Requirements:**
- Each correctness property listed above must be implemented as a single property-based test
- Tests should generate random valid inputs within the domain constraints
- Tests should verify the property holds across all generated inputs
- Failed tests should provide clear counterexamples for debugging

**Key Property Tests:**
- User registration uniqueness (Property 1)
- Profile data round-trip (Property 2)
- Authentication correctness (Property 4)
- Follow/unfollow idempotence (Property 13)
- Star/unstar idempotence (Property 13)
- Feed composition correctness (Property 14)
- Post distribution to all followers (Property 18)
- Count consistency for followers and stars (Property 12)
- Pagination correctness without duplicates (Property 29)
- Activity classification consistency (Property 26)

**Test Data Generators:**
- Random user credentials (valid and invalid)
- Random post content (within and exceeding limits)
- Random repository URLs
- Random follow/unfollow sequences
- Random star/unstar sequences
- Random feed scenarios with varying follower counts

### Integration Testing

**API Integration Tests:**
- End-to-end user registration and login flows
- Complete post creation and feed delivery flows
- GitHub OAuth integration flow
- Webhook processing from GitHub to automated post creation

**Database Integration Tests:**
- Complex queries with real database
- Transaction rollback scenarios
- Concurrent access patterns

### Performance Testing

**Load Testing:**
- Feed generation performance with large follower counts
- Search performance with large project databases
- Concurrent post creation and distribution

**Scalability Testing:**
- Message queue throughput for automated posts
- Cache hit rates for feed queries
- Database query performance under load

## Security Considerations

### Authentication & Authorization
- Passwords hashed using bcrypt with appropriate cost factor
- JWT tokens for API authentication with short expiration
- Refresh token rotation for extended sessions
- GitHub OAuth tokens encrypted at rest
- Role-based access control for project management

### Input Validation
- All user input sanitized to prevent XSS
- SQL injection prevention through parameterized queries
- Rate limiting on API endpoints to prevent abuse
- Character limits enforced on all text fields

### GitHub Integration Security
- Webhook signatures verified using HMAC
- OAuth state parameter validated to prevent CSRF
- Repository access verified before linking
- Minimal GitHub token scopes requested

### Data Privacy
- User emails not exposed in public APIs
- GitHub access tokens encrypted in database
- Soft deletes for user data to maintain referential integrity
- GDPR compliance for data export and deletion

## Deployment Architecture

### Infrastructure Components (Vercel Recommended)
- **Hosting**: Vercel for Next.js application with edge functions
- **Database**: Vercel Postgres or Supabase (PostgreSQL)
- **Cache**: Vercel KV (Redis) or Upstash Redis
- **Message Queue** (Optional): Vercel Queue or Upstash QStash for async webhook processing if needed
- **Object Storage**: Vercel Blob or AWS S3 for user avatars

### Alternative: Self-Hosted
- **Hosting**: Docker containers on AWS/GCP/Azure
- **Database**: PostgreSQL with read replicas
- **Cache**: Redis cluster
- **Message Queue**: RabbitMQ or AWS SQS
- **Load Balancer**: Nginx or cloud provider load balancer

### Scaling Strategy
- Next.js serverless functions scale automatically on Vercel
- Database connection pooling via Drizzle with postgres.js and PgBouncer
- Redis cache reduces database load for frequently accessed feeds
- Edge caching for static pages and assets
- ISR (Incremental Static Regeneration) for profile pages

### Monitoring & Observability
- Application metrics (request rates, error rates, latency)
- Database performance metrics (query times, connection pool usage)
- GitHub API rate limit tracking
- Message queue depth (if using async processing)
- Webhook delivery success/failure rates
- Distributed tracing for request flows
- Error tracking and alerting

## Future Enhancements

### Phase 2 Features
- Direct messaging between users
- Notifications for mentions and replies
- Rich media support in posts (images, code snippets)
- Project tags and categories for better discovery
- Trending projects and posts

### Phase 3 Features
- GitHub issue integration for feature requests
- Automated project health scoring
- Contributor matching based on skills and interests
- Project analytics dashboard for maintainers
- Mobile applications (iOS/Android)

### Technical Improvements
- GraphQL API for more efficient data fetching
- Real-time updates using WebSockets
- Full-text search using Elasticsearch
- Machine learning for project recommendations
- Automated release summary generation using LLMs
