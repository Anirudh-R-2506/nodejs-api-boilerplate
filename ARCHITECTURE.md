# Architecture Guide

## Overview

This boilerplate follows a **layered architecture** pattern with clear separation of concerns:

```
Request → Middleware → Route → Validation → Controller → Database → Response
```

## Layer Breakdown

### 1. Middleware Layer (`src/middlewares/`)

Processes requests before they reach route handlers.

**Execution Order:**
1. **Morgan** - HTTP request logging
2. **Helmet** - Security headers
3. **CORS** - Cross-origin resource sharing
4. **XSS** - Sanitize inputs
5. **Body Parsers** - JSON and URL-encoded
6. **Compression** - gzip compression
7. **Cookie Parser** - Parse cookies
8. **Passport** - Initialize authentication
9. **CAZ** - Client fingerprinting
10. **Request ID** - UUID tracking
11. **Rate Limiter** - Request throttling (route-specific)
12. **Validation** - Joi schema validation (route-specific)
13. **Auth** - JWT verification (route-specific)

### 2. Route Layer (`src/routes/`)

Defines API endpoints and maps them to controllers.

**Structure:**
```javascript
router.post('/login',
    authLimiter,           // Rate limiting
    validate(loginSchema), // Validation
    authController.login   // Controller
)

router.get('/me',
    authMiddleware,        // Authentication
    usersController.getMe  // Controller
)
```

### 3. Validation Layer (`*.validations.js`)

Joi schemas that validate request data (body, params, query).

**Benefits:**
- Type safety
- Format validation
- Custom validators
- Automatic error messages

### 4. Controller Layer (`*.controller.js`)

Business logic for handling requests.

**Responsibilities:**
- Extract data from request
- Call database/services
- Handle errors
- Format responses

**Pattern:**
```javascript
const handler = catchAsync(async (req, res) => {
    // 1. Extract data
    const { id } = req.params

    // 2. Query database
    const user = await db.user.findUnique({ where: { id } })

    // 3. Error handling
    if (!user) throw new ApiError(404, 'Not found')

    // 4. Send response
    res.json({ user })
})
```

### 5. Database Layer (`src/utils/db.js`)

Prisma ORM singleton for database operations.

**Features:**
- Connection pooling
- Graceful shutdown
- Transaction support
- Type-safe queries

### 6. Error Handling Layer (`src/middlewares/error.js`)

Centralized error handling with two-stage processing:

1. **errorConverter** - Converts all errors to ApiError format
2. **errorHandler** - Sends formatted error response

## Request Flow Example

### Example: Login Request

```
1. POST /v1/auth/login
   ↓
2. Morgan (logging)
   ↓
3. Helmet (security headers)
   ↓
4. CORS (origin check)
   ↓
5. XSS (sanitize input)
   ↓
6. Body Parser (parse JSON)
   ↓
7. CAZ (generate fingerprint)
   ↓
8. Request ID (generate UUID)
   ↓
9. authLimiter (rate limiting)
   ↓
10. validate(loginSchema) (Joi validation)
   ↓
11. authController.login
    - Find user by email
    - Verify password
    - Generate tokens
    - Save refresh token
    - Return user + tokens
   ↓
12. Response sent to client
```

## Security Architecture

### Authentication Flow

```
1. User registers/logs in
   → Password hashed with bcrypt
   → Access token generated (30 min)
   → Refresh token generated (30 days)
   → Refresh token hashed and stored in DB

2. User makes authenticated request
   → Sends access token in Authorization header
   → Passport verifies JWT signature
   → Auth middleware validates fingerprint
   → Request proceeds to controller

3. Access token expires
   → User sends refresh token
   → Server verifies token signature
   → Server checks token in whitelist
   → Server validates fingerprint
   → New tokens generated
   → Old refresh token invalidated
```

### Fingerprinting System

The CAZ (Customer A to Z) middleware creates a unique fingerprint:

```javascript
fingerprint = hash(
    IP address +
    User agent +
    Accept headers +
    DNT header +
    Language preference
)
```

**Purpose:**
- Prevents token sharing across devices
- Detects session hijacking
- Enables per-device logout

**Validation:**
- Fingerprint stored in JWT payload
- Compared on every authenticated request
- Mismatch = unauthorized

## Data Flow Patterns

### Pattern 1: Public Endpoint (No Auth)

```
Request → Route → Validation → Controller → Database → Response
```

Example: Register, Login

### Pattern 2: Protected Endpoint

```
Request → Route → Auth Middleware → Validation → Controller → Database → Response
```

Example: Get user profile, Update user

### Pattern 3: Rate Limited Endpoint

```
Request → Route → Rate Limiter → Validation → Controller → Database → Response
```

Example: Login (prevents brute force)

### Pattern 4: Fully Protected

```
Request → Route → Rate Limiter → Auth → Validation → Controller → Database → Response
```

Example: Sensitive operations

## Error Handling Strategy

### Error Types

1. **Operational Errors** (expected)
   - Validation errors (400)
   - Authentication errors (401)
   - Not found errors (404)
   - Business logic errors (custom)

2. **Programmer Errors** (unexpected)
   - Syntax errors
   - Null reference errors
   - Database connection failures

### Error Flow

```
Error thrown in controller
   ↓
catchAsync catches promise rejection
   ↓
errorConverter converts to ApiError
   ↓
errorHandler formats response
   ↓
- Development: Full error + stack trace
- Production: Generic message for non-operational errors
```

## Database Design Principles

### 1. Timestamps
All models have `createdAt` and `updatedAt`

### 2. UUIDs
Use UUIDs instead of auto-incrementing IDs for security

### 3. Soft Deletes
Use `active: false` instead of hard deletes

### 4. Indexes
Add indexes on:
- Foreign keys
- Frequently queried fields
- Unique constraints

### 5. Relations
Use Prisma relations for referential integrity

## Configuration Management

### Environment-Based Config

```javascript
// config.js validates and exports structured config
module.exports = {
    env: 'development',
    port: 3000,
    jwt: {
        secret: '...',
        accessExpirationMinutes: 30,
    },
    database: {
        url: '...'
    }
}
```

**Benefits:**
- Centralized configuration
- Validation at startup (fail fast)
- Type safety
- Easy to test

## Extensibility

### Adding New Features

1. **New Model**
   - Add to `schema.prisma`
   - Run migration
   - Generate Prisma client

2. **New Endpoint**
   - Run `bun run generate`
   - Edit generated files
   - Test

3. **New Middleware**
   - Create in `src/middlewares/`
   - Add to `app.js` (order matters!)
   - Test

4. **New Service**
   - Create in `src/services/`
   - Import in controllers
   - Keep business logic separate

## Testing Strategy (Future)

### Unit Tests
- Test individual functions
- Mock database calls
- Focus on business logic

### Integration Tests
- Test API endpoints
- Use test database
- Test complete flows

### Structure
```
tests/
├── unit/
│   ├── utils/
│   └── services/
├── integration/
│   ├── auth.test.js
│   └── users.test.js
└── fixtures/
```

## Performance Considerations

### 1. Connection Pooling
- Prisma: 10 connections (configurable)
- Redis: Automatic pooling

### 2. Caching Strategy
- Use Redis for:
  - Session data
  - Frequently accessed data
  - Rate limiting

### 3. Query Optimization
- Use Prisma select to fetch only needed fields
- Add indexes for frequently queried fields
- Use pagination for large datasets

### 4. Response Compression
- gzip enabled via compression middleware
- Automatic for responses > 1KB

## Monitoring & Observability

### Logging Levels

- **Debug**: Development only, verbose
- **Info**: Normal operations
- **Warn**: Unexpected but handled
- **Error**: Errors requiring attention

### Request Tracking

Every request gets:
- Unique UUID (`X-Request-Id`)
- Logged start and end
- Attached to all log entries
- Included in error responses

### Health Checks

```
GET /health → { status: 'healthy', uptime: 12345 }
```

Use for:
- Load balancer health checks
- Monitoring systems
- Uptime tracking

## Deployment Architecture

### Recommended Stack

```
Client
   ↓
CDN / Load Balancer
   ↓
API Server (multiple instances)
   ↓
PostgreSQL (primary + replicas)
   ↓
Redis (primary + replicas)
```

### Scaling Strategies

1. **Horizontal Scaling**
   - Run multiple API instances
   - Use load balancer
   - Stateless design enables easy scaling

2. **Database Scaling**
   - Read replicas for read-heavy workloads
   - Connection pooling
   - Query optimization

3. **Caching**
   - Redis for session data
   - CDN for static assets
   - Application-level caching

## Security Checklist

- ✅ HTTPS only in production
- ✅ Helmet security headers
- ✅ CORS properly configured
- ✅ Input validation on all endpoints
- ✅ XSS protection
- ✅ Rate limiting on sensitive endpoints
- ✅ Password hashing (bcrypt)
- ✅ JWT with short expiration
- ✅ Refresh token rotation
- ✅ Device fingerprinting
- ✅ Request ID tracking
- ✅ Error messages don't leak info
- ✅ Secrets in environment variables
- ✅ SQL injection prevention (Prisma)

---

This architecture provides a solid foundation for building scalable, secure, and maintainable APIs.
