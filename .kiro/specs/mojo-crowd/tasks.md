# Implementation Plan: Mojo Crowd

- [x] 1. Set up project structure and core dependencies
  - Initialize Next.js 14+ project with TypeScript and App Router
  - Install and configure Tailwind CSS and shadcn/ui components
  - Set up Drizzle ORM with PostgreSQL connection
  - Configure NextAuth.js v5 with GitHub OAuth and Credentials providers
  - Set up environment variables and configuration files
  - Initialize Git repository with .gitignore
  - _Requirements: All_

- [x] 2. Define database schema and set up Drizzle ORM
  - [x] 2.1 Create Drizzle schema with all tables and relations
    - Define users, projects, posts, follows, stars, and featureRequestStatuses tables
    - Set up enums for postType, followingType, starredType, and featureRequestStatus
    - Configure indexes for performance optimization
    - Define relations between tables
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 3.1, 4.1, 6.1, 9.5, 10.1, 10.2_
  
  - [ ]* 2.2 Write property test for schema validation
    - **Property 1: User registration creates unique accounts**
    - **Validates: Requirements 1.1**
  
  - [x] 2.3 Create database connection utility and migration setup
    - Set up lib/db.ts with Drizzle client
    - Configure Drizzle Kit for migrations
    - Create initial migration
    - _Requirements: 1.1, 2.1_
  
  - [ ]* 2.4 Write property test for database operations
    - **Property 2: Profile data persistence**
    - **Validates: Requirements 1.2**

- [-] 3. Implement authentication system
  - [x] 3.1 Configure NextAuth.js with providers
    - Set up GitHub OAuth provider with required scopes
    - Implement Credentials provider for email/password auth
    - Configure session strategy and callbacks
    - Create auth configuration in lib/auth.ts
    - _Requirements: 1.1, 1.4, 2.1_
  
  - [x] 3.2 Create user registration and login functionality
    - Implement user registration with password hashing (bcrypt)
    - Create login API route
    - Add password validation logic
    - _Requirements: 1.1, 1.4, 1.5_
  
  - [ ]* 3.3 Write property tests for authentication
    - **Property 3: Duplicate username rejection**
    - **Validates: Requirements 1.3**
    - **Property 4: Authentication round-trip**
    - **Validates: Requirements 1.4**
    - **Property 5: Password validation enforcement**
    - **Validates: Requirements 1.5**
  
  - [x] 3.4 Create auth UI pages
    - Build login page with form validation
    - Build registration page with form validation
    - Add error handling and user feedback
    - _Requirements: 1.1, 1.3, 1.4, 1.5_

- [x] 4. Build user profile management
  - [x] 4.1 Create user API routes
    - GET /api/users/[id] - Fetch user profile
    - PUT /api/users/[id] - Update user profile
    - GET /api/users/[id]/followers - Get user followers
    - GET /api/users/[id]/following - Get users/projects being followed
    - _Requirements: 1.2, 3.1, 10.1, 10.5_
  
  - [x] 4.2 Implement profile page UI
    - Create profile page component with user info display
    - Add edit profile functionality for own profile
    - Display follower/following counts
    - Show user's recent posts
    - Display linked projects
    - _Requirements: 1.2, 10.1, 10.4, 10.5_
  
  - [ ]* 4.3 Write property tests for profile operations
    - **Property 36: Profile data completeness**
    - **Validates: Requirements 10.1, 10.2, 10.5**

- [x] 5. Implement GitHub integration
  - [x] 5.1 Create GitHub API client utilities
    - Implement functions in lib/github.ts for GitHub API calls
    - Add repository metadata fetching
    - Add webhook registration/deletion
    - Add repository access validation
    - Implement webhook signature verification
    - _Requirements: 2.1, 2.2, 2.3, 5.2_
  
  - [x] 5.2 Create project linking API routes
    - POST /api/projects - Link new repository
    - GET /api/projects/[id] - Get project details
    - PUT /api/projects/[id] - Update project
    - DELETE /api/projects/[id] - Unlink repository
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  
  - [ ]* 5.3 Write property tests for repository linking
    - **Property 6: Repository linking creates project**
    - **Validates: Requirements 2.1**
    - **Property 7: Repository metadata completeness**
    - **Validates: Requirements 2.2**
    - **Property 8: Unauthorized repository rejection**
    - **Validates: Requirements 2.3**
    - **Property 9: Linked projects appear in profile**
    - **Validates: Requirements 2.4**
    - **Property 10: Multiple repository support**
    - **Validates: Requirements 2.5**
  
  - [x] 5.4 Build project linking UI
    - Create form to link repository with URL input
    - Add validation and error handling
    - Display linked projects in user profile
    - Add unlink functionality
    - _Requirements: 2.1, 2.3, 2.4, 2.5_

- [ ] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement post creation and management
  - [ ] 7.1 Create post API routes
    - POST /api/posts - Create new post
    - GET /api/posts/[id] - Get post details
    - DELETE /api/posts/[id] - Delete post
    - GET /api/posts/[id]/replies - Get post replies
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 9.3_
  
  - [ ] 7.2 Implement post creation with validation
    - Add character limit validation
    - Validate feature request posts have project reference
    - Support text content and optional links
    - Handle threaded replies with parentPostId
    - _Requirements: 4.1, 4.2, 4.4, 4.5_
  
  - [ ]* 7.3 Write property tests for post operations
    - **Property 16: Post creation and storage**
    - **Validates: Requirements 4.1**
    - **Property 17: Feature request validation**
    - **Validates: Requirements 4.2**
    - **Property 19: Character limit enforcement**
    - **Validates: Requirements 4.4**
    - **Property 20: Post content flexibility**
    - **Validates: Requirements 4.5**
  
  - [ ] 7.4 Build post creation UI components
    - Create post composer component with character counter
    - Add feature request toggle with project selector
    - Implement reply functionality
    - Add post display component
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 9.3_

- [ ] 8. Implement follow system
  - [ ] 8.1 Create follow API routes
    - POST /api/follows - Create follow relationship
    - DELETE /api/follows/[id] - Remove follow relationship
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  
  - [ ] 8.2 Implement follow/unfollow logic with count management
    - Create follow relationship for users and projects
    - Update follower counts on follow/unfollow
    - Prevent duplicate follows
    - _Requirements: 3.1, 3.2, 3.3, 3.5_
  
  - [ ]* 8.3 Write property tests for follow system
    - **Property 11: Follow relationship creation**
    - **Validates: Requirements 3.1**
    - **Property 12: Relationship count consistency**
    - **Validates: Requirements 3.2, 6.1, 6.3**
    - **Property 13: Relationship round-trip idempotence**
    - **Validates: Requirements 3.3, 6.2**
    - **Property 15: Duplicate relationship prevention**
    - **Validates: Requirements 3.5, 6.5**
  
  - [ ] 8.4 Create follow UI components
    - Add follow/unfollow button component
    - Display follower/following counts
    - Show follow status
    - _Requirements: 3.1, 3.2, 3.3_

- [ ] 9. Implement star system
  - [ ] 9.1 Create star API routes
    - POST /api/stars - Star a post or project
    - DELETE /api/stars/[id] - Unstar an item
    - _Requirements: 6.1, 6.2, 6.5_
  
  - [ ] 9.2 Implement star/unstar logic with count management
    - Create star records for posts and projects
    - Update star counts
    - Prevent duplicate stars
    - _Requirements: 6.1, 6.2, 6.3, 6.5_
  
  - [ ]* 9.3 Write property tests for star system
    - Tests covered by Property 12, 13, and 15 from follow system
    - **Property 24: Starred items retrieval**
    - **Validates: Requirements 6.4**
  
  - [ ] 9.4 Create star UI components
    - Add star button component with count display
    - Show starred status
    - Create starred items view in profile
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 10. Build feed system
  - [ ] 10.1 Implement feed generation logic
    - Create lib/feed.ts with feed query logic
    - Query posts from followed users and projects
    - Sort by reverse chronological order
    - Implement pagination
    - _Requirements: 3.4, 8.1, 8.3_
  
  - [ ] 10.2 Create feed API route with caching
    - GET /api/feed - Get personalized feed
    - Implement Redis caching for feed pages
    - Add cache invalidation on new follows
    - _Requirements: 3.4, 8.1, 8.3_
  
  - [ ]* 10.3 Write property tests for feed system
    - **Property 14: Feed composition and ordering**
    - **Validates: Requirements 3.4, 8.1**
    - **Property 29: Feed pagination correctness**
    - **Validates: Requirements 8.3**
    - **Property 30: Post data completeness**
    - **Validates: Requirements 8.4, 8.5**
  
  - [ ] 10.4 Build feed UI page
    - Create main feed page component
    - Implement infinite scroll or pagination
    - Display posts with author info and interactions
    - Add loading states
    - _Requirements: 3.4, 8.1, 8.3, 8.4, 8.5_

- [ ] 11. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Implement GitHub webhook handler
  - [ ] 12.1 Create webhook endpoint
    - POST /api/webhooks/github - Receive GitHub events
    - Verify webhook signatures
    - Parse event types (release, pull_request)
    - _Requirements: 5.1, 5.2_
  
  - [ ] 12.2 Implement event processing logic
    - Create lib/github-events.ts with event handlers
    - Process release events and create automated posts
    - Process merged PR events and create automated posts
    - Generate release summaries
    - Set isAutomated flag on posts
    - _Requirements: 5.2, 5.3, 5.5_
  
  - [ ]* 12.3 Write property tests for automated posts
    - **Property 21: Automated release post generation**
    - **Validates: Requirements 5.2**
    - **Property 22: Release post completeness**
    - **Validates: Requirements 5.3**
    - **Property 23: Automated post identification**
    - **Validates: Requirements 5.5**
  
  - [ ] 12.3 Implement post distribution to project followers
    - Distribute automated posts to all project followers
    - Add posts to follower feeds
    - _Requirements: 5.4_
  
  - [ ]* 12.4 Write property test for post distribution
    - **Property 18: Post distribution to followers**
    - **Validates: Requirements 4.3, 5.4**

- [ ] 13. Implement project search and discovery
  - [ ] 13.1 Create search API route
    - GET /api/projects/search - Search projects with filters
    - Support filtering by language, activity status, keywords
    - Implement activity classification (90-day rule)
    - Implement relevance ranking algorithm
    - _Requirements: 7.1, 7.2, 7.3, 7.5_
  
  - [ ]* 13.2 Write property tests for search
    - **Property 25: Search filtering accuracy**
    - **Validates: Requirements 7.1**
    - **Property 26: Activity status classification**
    - **Validates: Requirements 7.2, 7.3**
    - **Property 27: Project details completeness**
    - **Validates: Requirements 7.4**
    - **Property 28: Search result ranking**
    - **Validates: Requirements 7.5**
  
  - [ ] 13.3 Build search UI page
    - Create search page with filter controls
    - Display search results with project info
    - Show activity indicators (active/abandoned)
    - Add sorting options
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [ ] 13.4 Create project detail page
    - Display full project information
    - Show contributor count, stars, recent activity
    - Display recent automated posts
    - Add follow and star buttons
    - _Requirements: 7.4, 10.2_

- [ ] 14. Implement feature request management
  - [ ] 14.1 Create feature request API routes
    - GET /api/projects/[id]/feature-requests - Get all feature requests for project
    - PUT /api/projects/[id]/feature-requests/[postId]/status - Update feature request status
    - _Requirements: 9.1, 9.2, 9.5_
  
  - [ ] 14.2 Implement feature request notification system
    - Notify project maintainers when feature requests are created
    - Track feature request status (acknowledged, planned, completed)
    - _Requirements: 9.1, 9.5_
  
  - [ ]* 14.3 Write property tests for feature requests
    - **Property 31: Maintainer notification on feature requests**
    - **Validates: Requirements 9.1**
    - **Property 32: Feature request filtering**
    - **Validates: Requirements 9.2**
    - **Property 33: Threaded reply visibility**
    - **Validates: Requirements 9.3**
    - **Property 34: Engagement tracking accuracy**
    - **Validates: Requirements 9.4**
    - **Property 35: Feature request status management**
    - **Validates: Requirements 9.5**
  
  - [ ] 14.4 Build feature request UI
    - Create feature request view for project maintainers
    - Add status update controls
    - Display engagement metrics (stars, replies)
    - Show threaded replies
    - _Requirements: 9.2, 9.3, 9.4, 9.5_

- [ ] 15. Add security and error handling
  - [ ] 15.1 Implement input validation and sanitization
    - Add Zod schemas for all API inputs
    - Sanitize user input to prevent XSS
    - Enforce character limits
    - _Requirements: 1.3, 1.5, 4.4_
  
  - [ ] 15.2 Add rate limiting
    - Implement rate limiting middleware for API routes
    - Add rate limits for post creation, follows, stars
    - _Requirements: All_
  
  - [ ] 15.3 Implement comprehensive error handling
    - Add error handling for all API routes
    - Return appropriate HTTP status codes
    - Provide user-friendly error messages
    - Log errors for monitoring
    - _Requirements: All_
  
  - [ ] 15.4 Add authorization checks
    - Verify users can only edit their own data
    - Check project ownership for management actions
    - Validate GitHub token scopes
    - _Requirements: 2.3, 9.5_

- [ ] 16. Implement caching and performance optimizations
  - [ ] 16.1 Set up Redis caching
    - Configure Redis client in lib/redis.ts
    - Implement feed caching with TTL
    - Add cache invalidation logic
    - _Requirements: 3.4, 8.1_
  
  - [ ] 16.2 Optimize database queries
    - Add database indexes for common queries
    - Implement query result caching where appropriate
    - Use Drizzle's query builder efficiently
    - _Requirements: All_
  
  - [ ] 16.3 Implement ISR for static pages
    - Configure ISR for profile pages
    - Set up revalidation strategies
    - _Requirements: 10.1, 10.2_

- [ ] 17. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 18. Polish UI and add final touches
  - [ ] 18.1 Implement responsive design
    - Ensure all pages work on mobile, tablet, and desktop
    - Test and fix layout issues
    - _Requirements: All_
  
  - [ ] 18.2 Add loading and empty states
    - Create skeleton loaders for async content
    - Add empty state messages for feeds, profiles, etc.
    - _Requirements: All_
  
  - [ ] 18.3 Improve accessibility
    - Add ARIA labels and roles
    - Ensure keyboard navigation works
    - Test with screen readers
    - _Requirements: All_
  
  - [ ] 18.4 Add animations and transitions
    - Implement smooth transitions for interactions
    - Add micro-animations for better UX
    - _Requirements: All_
