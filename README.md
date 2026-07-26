# test

Built with [Grit](https://gritframework.dev) — Go + React. Built with Grit.

## About This App

This project is a full-stack web application serving as a robust foundation for building scalable services. Out of the box, it provides:
- A high-performance **Go REST API** backend powered by Gin and GORM.
- A modern, lightning-fast **React Web App** (built with Vite) using Tailwind CSS.
- A dedicated **Admin Panel** for managing data and internal operations.
- Shared packages for types, schemas, and constants to keep the backend and frontend perfectly in sync.

*(Note: Replace this section with a description of your specific business logic or app features as you build them out!)*

## Quick Start

```bash
# 1. Install Air for Go hot reloading
go install github.com/air-verse/air@latest

# 2. Start infrastructure (PostgreSQL, Redis, MinIO, Mailhog)
docker compose up -d

# 3. Install frontend dependencies
pnpm install

# 4. Start all services (API auto-reloads on file changes)
pnpm dev
```

## Project Structure

```
test/
├── apps/
│   ├── api/          # Go backend (Gin + GORM)
│   ├── web/          # Vite + React frontend
│   └── admin/        # Vite + React admin panel
├── packages/
│   └── shared/       # Shared types, schemas, constants
├── docker-compose.yml
└── turbo.json
```

## Services

| Service       | URL                          |
|---------------|------------------------------|
| API           | http://localhost:8080         |
| GORM Studio   | http://localhost:8080/studio  |
| Web App       | http://localhost:3000         |
| Admin Panel   | http://localhost:3001         |
| PostgreSQL    | localhost:5434               |
| Redis         | localhost:6380               |
| MinIO Console | http://localhost:9003         |
| Mailhog       | http://localhost:8025         |

## Development

```bash
# Run Go API with hot reload
cd apps/api && air

# Run Vite web app
cd apps/web && pnpm dev

# Run admin panel
cd apps/admin && pnpm dev

# Run all services via Turborepo
pnpm dev
```

## Start Without Docker

If you prefer not to use Docker, you can run the services locally and use cloud providers for infrastructure.

1. **Set up Infrastructure Services:**
   Create free tier accounts for the following services and get their connection strings/API keys:
   - **[Neon](https://neon.tech)** for PostgreSQL
   - **[Upstash](https://upstash.com)** for Redis
   - **[Cloudflare R2](https://dash.cloudflare.com)** for File Storage
   - **[Resend](https://resend.com)** for Email

2. **Configure Environment Variables:**
   ```bash
   cp .env.cloud.example .env
   ```
   Open `.env` and fill in the keys you obtained from the services above.

3. **Install Dependencies:**
   Install Node packages for the frontends:
   ```bash
   pnpm install
   ```

4. **Start the API Backend (Go):**
   In a new terminal window, start the Go backend:
   ```bash
   cd apps/api
   go install github.com/air-verse/air@latest # if not already installed
   air
   ```

5. **Start the Frontends:**
   In another terminal window, from the root of the project, run:
   ```bash
   pnpm dev
   ```
   This will start both the Web App and Admin Panel concurrently via Turborepo.

## Tech Stack

- **Backend:** Go + Gin + GORM
- **Frontend:** Vite + React + TypeScript (TanStack Router)
- **Styling:** Tailwind CSS + shadcn/ui
- **Database:** PostgreSQL
- **Cache:** Redis
- **Monorepo:** Turborepo + pnpm
- **Validation:** Zod (shared schemas)
- **Data Fetching:** React Query (TanStack Query)

---

*Built with Grit v3.90.0*
