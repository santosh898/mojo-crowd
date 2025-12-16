# GitHub Integration Setup

This document explains how to set up GitHub OAuth and webhook integration for Mojo Crowd.

## Prerequisites

1. A GitHub account
2. A GitHub OAuth App
3. Environment variables configured

## GitHub OAuth App Setup

1. Go to GitHub Settings > Developer settings > OAuth Apps
2. Click "New OAuth App"
3. Fill in the application details:
   - **Application name**: Mojo Crowd (or your preferred name)
   - **Homepage URL**: `http://localhost:3000` (for development) or your production URL
   - **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
4. Click "Register application"
5. Copy the **Client ID** and **Client Secret**

## Environment Variables

Add the following to your `.env` file:

```bash
# GitHub OAuth
GITHUB_ID="your-github-oauth-app-client-id"
GITHUB_SECRET="your-github-oauth-app-client-secret"

# GitHub Webhook Secret (generate a random string)
GITHUB_WEBHOOK_SECRET="your-random-webhook-secret"

# NextAuth.js (required for OAuth)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret"
```

## How It Works

### User Authentication
1. Users can sign up with email/password or GitHub OAuth
2. Users who signed up with email/password can later connect their GitHub account
3. GitHub connection is required to link repositories

### Repository Linking
1. Users with connected GitHub accounts can link repositories they have admin access to
2. When linking, the system:
   - Verifies the user has admin access to the repository
   - Fetches repository metadata from GitHub API
   - Registers a webhook for release and pull request events
   - Stores the project in the database

### Webhooks
1. GitHub sends webhook events to `/api/webhooks/github` when:
   - New releases are published
   - Pull requests are merged
2. The system creates automated posts for these events
3. Automated posts are distributed to all project followers

## Development vs Production

### Development (with tunnel)
- **Repository linking**: ✅ Works fully
- **Webhooks**: ✅ Enabled (via `GITHUB_WEBHOOK_URL`)
- **Automated posts**: ✅ Works for releases and PRs
- **Manual posts**: ✅ Works normally
- **Authentication**: ✅ Uses localhost (unaffected)

### Production (public URL)
- **Repository linking**: ✅ Works fully
- **Webhooks**: ✅ Enabled (uses `NEXTAUTH_URL` if `GITHUB_WEBHOOK_URL` not set)
- **Automated posts**: ✅ Works for releases and PRs
- **Manual posts**: ✅ Works normally

## Troubleshooting

### "GitHub account not connected" Error
- This means the user doesn't have a GitHub access token
- Solution: User needs to connect their GitHub account via the profile page

### "You must have admin access to link this repository"
- The user doesn't have admin permissions on the repository
- Solution: User needs to be an admin/owner of the repository to link it

### "Failed to register webhook: 422 Unprocessable Entity"
- **In Development**: This is expected! Webhooks are automatically disabled for localhost
- **In Production**: Check that your domain is publicly accessible
- Verify `NEXTAUTH_URL` points to your public domain (not localhost)

### Webhook Registration Fails (Production)
- Check that `GITHUB_WEBHOOK_SECRET` is set
- Verify the user has admin access to the repository
- Ensure `NEXTAUTH_URL` is set to your public domain
- Make sure your server is publicly accessible on the internet

### GitHub API Rate Limits
- GitHub API has rate limits (5000 requests/hour for authenticated users)
- The system handles rate limit errors gracefully
- Consider implementing caching for frequently accessed data

### Testing Webhooks in Development
To test webhooks locally, you need a public URL that GitHub can reach. You can use:

1. **ngrok**: `ngrok http 3000` 
2. **localtunnel**: `npx localtunnel --port 3000`
3. **Cloudflare Tunnel**: For more permanent setups
4. **Custom tunnels**: Like `https://5edb019a755754.lhr.life`

Add the tunnel URL to your `.env` file:
```bash
# Keep your local auth URL
NEXTAUTH_URL="http://localhost:3000"

# Add tunnel URL for webhooks only
GITHUB_WEBHOOK_URL="https://your-tunnel-url.com"
```

**Important**: 
- Keep `NEXTAUTH_URL` as localhost for local development
- Only use `GITHUB_WEBHOOK_URL` for the public webhook endpoint
- Make sure your local server is running on the same port that your tunnel forwards to!

## Security Notes

1. **Webhook Signature Verification**: All webhook payloads are verified using HMAC-SHA256
2. **Access Token Storage**: GitHub access tokens are stored securely in the database
3. **Repository Access**: Only repositories with admin access can be linked
4. **Environment Variables**: Keep GitHub secrets secure and never commit them to version control