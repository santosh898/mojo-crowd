# Mojo Crowd

A social networking platform for open source developers that combines Twitter-like interactions with GitHub integration.

## Getting Started

### Prerequisites

- Node.js 20+ or Bun
- PostgreSQL database
- GitHub OAuth App (for authentication)

### Environment Setup

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update the environment variables in `.env`:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `NEXTAUTH_SECRET`: Generate with `openssl rand -base64 32`
   - `GITHUB_ID` and `GITHUB_SECRET`: From your GitHub OAuth App
   - `GITHUB_WEBHOOK_SECRET`: Secret for GitHub webhook verification

### Database Setup

1. Generate the initial migration:
   ```bash
   bun run db:generate
   ```

2. Push the schema to your database:
   ```bash
   bun run db:push
   ```

3. (Optional) Open Drizzle Studio to view your database:
   ```bash
   bun run db:studio
   ```

### Development

Run the development server:

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Note**: The application uses protected routes. You'll be redirected to `/login` if you're not authenticated. After logging in, you'll be redirected to your feed at `/feed`.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: NextAuth.js v5
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Caching**: Redis (optional)

## Project Structure

```
app/
├── drizzle/              # Database schema and migrations
├── src/
│   ├── app/             # Next.js app router pages
│   ├── components/      # React components
│   └── lib/             # Utility functions and configurations
├── public/              # Static assets
└── package.json
```

## Available Scripts

- `bun run dev` - Start development server
- `bun run build` - Build for production
- `bun run start` - Start production server
- `bun run lint` - Run linter
- `bun run format` - Format code
- `bun run db:generate` - Generate database migrations
- `bun run db:migrate` - Run migrations
- `bun run db:push` - Push schema to database
- `bun run db:studio` - Open Drizzle Studio

## License

MIT
