# Navigation Guide

## How to Access Your Profile

Once logged in, users can access their profile in multiple ways:

### 1. **Navigation Bar (Primary Method)**
- After logging in, you'll see a navigation bar at the top of every page
- Your avatar and username appear in the top-right corner
- Click on your avatar/username to navigate to your profile page
- The URL will be: `/profile/[your-username]`

### 2. **Direct URL**
- Navigate directly to `/profile/[your-username]`
- Replace `[your-username]` with your actual username

## Navigation Bar Features

The navigation bar includes:
- **Mojo Crowd** logo (links to home/feed)
- **Feed** - Your personalized feed
- **Discover** - Search and discover projects (coming soon)
- **Profile Avatar + Username** - Click to view your profile
- **Sign Out** button

## Profile Page Features

When viewing your own profile, you can:
- See your profile stats (followers, following, posts, stars)
- View your bio and GitHub username
- **Edit Profile** button (only visible on your own profile)
- Switch between **Posts** and **Projects** tabs
- View all your linked GitHub projects
- See your recent posts

## Edit Profile

Click the "Edit Profile" button on your profile to update:
- Username
- Bio (up to 500 characters)
- Avatar URL

## Route Structure

```
/                           → Redirects to /feed (if logged in) or /login
/login                      → Login page
/register                   → Registration page
/feed                       → Your personalized feed (protected)
/profile/[username]         → User profile page (protected)
/api/users/[id]            → User API endpoint
/api/users/[id]/followers  → User followers API
/api/users/[id]/following  → User following API
```

## Protected Routes

All routes under the `(main)` group are protected and require authentication:
- `/feed`
- `/profile/[username]`

If you're not logged in, you'll be redirected to `/login`.
