# MAWTHOOQ — Local Development Guide

## Prerequisites

- [Node.js](https://nodejs.org/) (v20 or later)
- [pnpm](https://pnpm.io/) (v12+)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with Docker Compose)
- [Git](https://git-scm.com/)

## Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd mawthooq
```

### 2. Install dependencies
```bash
pnpm install
```

### 3. Environment variables
Copy the environment files and adjust values as needed:
```bash
cp .env.example .env
# Edit .env with your local settings
```

### 3. Start infrastructure services (Docker Compose)
```bash
docker compose up -d
```
This starts:
- **PostgreSQL** on port `5432` (database: `mawthooq`, user: `mawthooq`, password: `mawthooq_pass`)
- **Redis** on port `6379`
- **MinIO** on ports `9000` (API) and `9001` (Console)

Wait for services to be healthy:
```bash
docker compose ps
```

### 4. Run database migrations
```bash
pnpm exec prisma migrate deploy
# Or using TypeORM migrations:
# pnpm typeorm migration:run
```

### 5. Start the development servers
From the root directory:
```bash
pnpm dev
```

This concurrently starts:
- **API** (NestJS): `http://localhost:3000`
- **Web App** (Next.js): `http://localhost:3001` (or as configured)
- **Mobile App** (Expo): `expo start`

### 6. Verify everything is working
```bash
# Check API health
curl http://localhost:3000

# Check API auth routes
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","nameAr":"اسم الاختبار","nameEn":"Test User"}'

# Check database connection
docker exec -it mawthooq-postgres-1 psql -U mawthooq -d mawthooq -c "\dt"
```

### 6. Shutdown
```bash
# Stop all services
docker compose down

# Or stop specifically
docker compose stop
```

## Development Commands

| Command | Description |
|---------|-------------|
| `pnpm install` | Install all workspace dependencies |
| `pnpm build` | Build all apps (API, Web, Mobile) |
| `pnpm lint:all` | Run ESLint on entire workspace |
| `pnpm typecheck` | Run TypeScript type check |
| `pnpm test` | Run all tests |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:reset` | Reset database (development only) |

## Troubleshooting

- **Docker Compose fails**: Ensure Docker Desktop is running and has sufficient resources
- **Port conflicts**: Change port mappings in `docker-compose.yml`
- **TypeScript errors**: Run `pnpm typecheck` for detailed output
- **Authentication issues**: Check `.env` file for correct JWT secrets

## Notes

- Never commit `.env` files with real credentials
- The API uses JWT access tokens (15min expiry) with refresh token rotation
- Media uploads go to MinIO (local development) or Cloudinary (production)
- CORS is configured for `http://localhost:3000` and `http://localhost:3001`
