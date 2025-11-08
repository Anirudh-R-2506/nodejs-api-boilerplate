# Quick Start Guide

Get your API up and running in 5 minutes!

## Prerequisites

- **Bun** (v1.0+) or **Node.js** (v18+)
- **PostgreSQL** (v12+)
- **Redis** (optional, for caching/queues)

## Step-by-Step Setup

### 1. Install Dependencies

```bash
cd node_boilerplate
bun install
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Generate JWT secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Edit .env and set:
# - DATABASE_URL (your PostgreSQL connection string)
# - JWT_SECRET (the generated secret above)
# - REDIS_HOST (if using Redis)
```

### 3. Set Up Database

```bash
# Generate Prisma client
bun run db:client

# Create and run migrations
bun run db:migrate
```

### 4. Start Development Server

```bash
bun run dev
```

You should see:
```
╔════════════════════════════════════════════════════════════╗
║          🚀 Node.js API Server Started                    ║
║          Environment: development                          ║
║          Port: 3000                                        ║
╚════════════════════════════════════════════════════════════╝
```

### 5. Test the API

#### Check health
```bash
curl http://localhost:3000/health
```

#### Register a user
```bash
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123",
    "name": "Test User"
  }'
```

You'll get back:
```json
{
  "user": {
    "id": "uuid",
    "email": "test@example.com",
    "name": "Test User"
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### Access protected endpoint
```bash
# Copy the accessToken from above and use it here
curl http://localhost:3000/v1/users/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Next Steps

### Generate a New Endpoint

```bash
bun run generate
```

Follow the prompts to create a new endpoint (e.g., "posts", "comments").

This will generate:
- `src/routes/v1/{name}/{name}.controller.js`
- `src/routes/v1/{name}/{name}.route.js`
- `src/routes/v1/{name}/{name}.validations.js`

And automatically register the route!

### View Database in Prisma Studio

```bash
bun run db:studio
```

Opens a browser-based database GUI at `http://localhost:5555`

### Common Commands

```bash
# Development
bun run dev                 # Start with hot reload

# Database
bun run db:migrate          # Create new migration
bun run db:deploy           # Deploy migrations (production)
bun run db:client           # Regenerate Prisma client
bun run db:studio           # Open database GUI

# Code generation
bun run generate            # Generate new endpoint

# Production
bun run start               # Start production server
```

## Troubleshooting

### Database Connection Failed

1. Check PostgreSQL is running
2. Verify DATABASE_URL in .env
3. Ensure database exists: `createdb mydb`

### JWT Secret Not Set

```bash
# Generate and add to .env
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
```

### Port Already in Use

Change PORT in .env to a different value:
```
PORT=3001
```

### Prisma Client Not Generated

```bash
bun run db:client
```

## Project Structure at a Glance

```
src/
├── config/         # Configuration files
├── middlewares/    # Express middlewares
├── routes/         # API routes
│   └── v1/
│       ├── auth/   # Authentication endpoints
│       └── users/  # User management
├── utils/          # Utility functions
├── app.js          # Express app setup
└── index.js        # Server entry point
```

## API Documentation

See [README.md](README.md) for complete API documentation.

## Architecture Details

See [ARCHITECTURE.md](ARCHITECTURE.md) for in-depth architecture guide.

## Need Help?

- Check the [README.md](README.md) for detailed documentation
- Review [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- Open an issue on GitHub

---

**Happy coding! 🚀**
