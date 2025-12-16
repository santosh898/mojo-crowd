# Mojo Crowd

A Twitter-like social platform for open source developers to discover, follow, and contribute to projects.

## Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- pnpm (recommended) or npm

## Getting Started

### 1. Start the Database

Start PostgreSQL and pgAdmin using Docker Compose:

```bash
docker-compose up -d
```

This will start:
- **PostgreSQL** on `localhost:5432`
  - Database: `mojo_crowd`
  - User: `postgres`
  - Password: (empty)
  
- **pgAdmin** on `http://localhost:5050`
  - Email: `admin@example.com`
  - Password: `admin`

### 2. Connect to Database in pgAdmin

1. Open http://localhost:5050 in your browser
2. Login with `admin@example.com` / `admin`
3. Add a new server:
   - **General > Name**: Mojo Crowd DB
   - **Connection > Host**: `postgres` (use container name)
   - **Connection > Port**: `5432`
   - **Connection > Database**: `mojo_crowd`
   - **Connection > Username**: `postgres`
   - **Connection > Password**: (leave empty)

### 3. Install Dependencies

```bash
pnpm install
```

### 4. Set Up Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and add your GitHub OAuth credentials.

### 5. Run Database Migrations

```bash
pnpm db:push
```

### 6. Start Development Server

```bash
pnpm dev
```

Open http://localhost:3000 in your browser.

## Useful Commands

```bash
# Start database
docker-compose up -d

# Stop database
docker-compose down

# View database logs
docker-compose logs -f postgres

# Reset database (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d
```

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: NextAuth.js v5
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Language**: TypeScript

## Project Structure

```
app/              # Next.js app directory
├── (auth)/       # Auth pages (login, register)
├── (main)/       # Main app pages (feed, profile, etc.)
├── api/          # API routes
└── actions/      # Server actions

components/       # React components
lib/              # Utility functions and configs
drizzle/          # Database schema and migrations
```

## Documentation

- [Requirements](.kiro/specs/mojo-crowd/requirements.md)
- [Design](.kiro/specs/mojo-crowd/design.md)
- [Tasks](.kiro/specs/mojo-crowd/tasks.md)
