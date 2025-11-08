# CLAUDE.md

This file provides comprehensive guidance to Claude Code and other AI coding assistants when working with this Node.js API boilerplate.

## Repository Overview

This is a **production-grade, universal Node.js API boilerplate** designed to be dropped into any project and start building immediately. It includes complete authentication, notification, queue, and email systems out of the box.

### Key Philosophy

- **Universal**: No application-specific features (no workspaces, no RBAC, no domain logic)
- **Production-Ready**: Battle-tested patterns from real-world applications
- **Modular**: Each system can be used independently or together
- **Secure**: Security best practices baked in from day one
- **Scalable**: Queue-based architecture for handling high loads

## Technology Stack

- **Runtime**: Bun (with Node.js compatibility)
- **Framework**: Express 5
- **Database**: PostgreSQL with Prisma ORM 6
- **Queue**: bee-queue with Redis backend
- **Email**: Nodemailer with EJS templates
- **Authentication**: JWT with device fingerprinting
- **Validation**: Joi schemas
- **Security**: Helmet, XSS sanitization, rate limiting, AES-256-CBC encryption

## Project Structure

```
node_boilerplate/
├── src/
│   ├── routes/v1/           # API routes organized by version
│   │   ├── auth/            # Authentication endpoints
│   │   ├── users/           # User management endpoints
│   │   └── notifications/   # Notification endpoints
│   ├── middlewares/         # Express middlewares
│   │   ├── auth.js          # JWT authentication
│   │   ├── caz.js           # Client fingerprinting (CAZ)
│   │   ├── error.js         # Global error handler
│   │   ├── rateLimiter.js   # Rate limiting configs
│   │   └── validate.js      # Request validation
│   ├── services/            # Business logic services
│   │   ├── email/           # Email service with templates
│   │   ├── notification/    # Notification dispatcher
│   │   └── queue/           # Background job processing
│   ├── utils/               # Utility functions
│   │   ├── ApiError.js      # Custom error class
│   │   ├── catchAsync.js    # Async error wrapper
│   │   ├── db.js            # Prisma client
│   │   ├── jwt.js           # JWT utilities
│   │   ├── hashToken.js     # Token hashing
│   │   ├── encryption.js    # AES encryption utilities
│   │   └── pick.js          # Object property picker
│   ├── config/              # Configuration files
│   │   ├── config.js        # Environment configuration
│   │   ├── logger.js        # Winston logger
│   │   ├── morgan.js        # HTTP request logger
│   │   └── passport.js      # Passport JWT strategy
│   ├── app.js               # Express app setup
│   └── index.js             # Server entry point
├── prisma/
│   └── schema.prisma        # Database schema
├── examples/                # Usage examples
│   ├── email.example.js
│   ├── notifications.example.js
│   ├── queues.example.js
│   └── encryption.example.js
├── templates/               # Plop code generation templates
└── .env.example             # Environment variables template
```

## Core Systems

### 1. Authentication System

**Location**: `src/routes/v1/auth/`

**Pattern**: Route → Controller → Validation

#### Features:
- JWT access + refresh token system
- Device fingerprinting (prevents token sharing across devices)
- Token whitelisting (enables revocation)
- Email verification with OTP
- Password reset with OTP
- Welcome emails on registration

#### Key Files:
- `auth.route.js` - Express router with rate limiting
- `auth.controller.js` - Business logic
- `auth.validations.js` - Joi validation schemas

#### Endpoints:
```javascript
POST /v1/auth/register               // Register new user (sends welcome email)
POST /v1/auth/login                  // Login user
POST /v1/auth/refresh                // Refresh access token
POST /v1/auth/logout                 // Logout (invalidate token)
POST /v1/auth/send-verification-otp  // Send email verification OTP
POST /v1/auth/verify-email           // Verify email with OTP
POST /v1/auth/forgot-password        // Request password reset OTP
POST /v1/auth/reset-password         // Reset password with OTP
```

#### Usage Example:
```javascript
// In your controller
const { generateTokens, addRefreshTokenToWhitelist } = require('../utils/jwt')
const { v4: uuidv4 } = require('uuid')

// Generate tokens
const jti = uuidv4()
const tokens = generateTokens({ user, jti, caz: req.caz })

// Add to whitelist
await addRefreshTokenToWhitelist({
    jti,
    refreshToken: tokens.refreshToken,
    userId: user.id,
    caz: req.caz,
    ip: req.caz.ip,
})
```

### 2. Email System

**Location**: `src/services/email/`

**Pattern**: Service-based with EJS templates

#### Features:
- Gmail SMTP support
- AWS SES support (configurable)
- Rebrandable templates (company name, logo, colors)
- HTML email templates with responsive design
- Template types: OTP, Notification (INFO/SUCCESS/WARNING/ERROR), Welcome

#### Key Files:
- `index.js` - Email service functions
- `templates/otp.ejs` - OTP verification template
- `templates/notification.ejs` - General notification template
- `templates/welcome.ejs` - Welcome email template

#### Functions:
```javascript
const emailService = require('../services/email')

// Basic email
await emailService.sendEmail(to, subject, text)

// OTP email
await emailService.sendOtp(to, otp)

// Notification email with type
await emailService.sendNotificationEmail(to, subject, message, {
    type: 'INFO',           // INFO, SUCCESS, WARNING, ERROR
    ctaText: 'View Now',
    ctaUrl: 'https://...',
})

// Welcome email
await emailService.sendWelcomeEmail(to, { name, email })

// Custom templated email
await emailService.sendTemplatedEmail({
    to,
    template: 'notification',  // otp, notification, welcome
    subject,
    context: { ... }
})
```

#### Configuration:
Email branding is configured via environment variables:
```bash
EMAIL_COMPANY_NAME=MyApp
EMAIL_LOGO_URL=https://yourapp.com/logo.png
EMAIL_PRIMARY_COLOR=#007bff
EMAIL_SUPPORT_EMAIL=support@yourapp.com
```

### 3. Notification System

**Location**: `src/services/notification/`

**Pattern**: Service-based with dual dispatch (Email + Database)

#### Features:
- Dual-channel dispatch (email + database notifications)
- Single user, bulk, and system-wide notifications
- Channel selection (EMAIL, DATABASE, or BOTH)
- Notification types: SYSTEM, INFO, SUCCESS, WARNING, ERROR, SECURITY
- Metadata support for additional data
- Action URL support for deep linking

#### Key Files:
- `index.js` - Notification service with dispatch functions

#### Functions:
```javascript
const notificationService = require('../services/notification')
const { NOTIFICATION_TYPES, NOTIFICATION_CHANNELS } = notificationService

// Single user notification
await notificationService.dispatchNotification({
    userId: 'user-id',
    type: NOTIFICATION_TYPES.INFO,
    title: 'Notification Title',
    message: 'Notification message',
    channel: NOTIFICATION_CHANNELS.BOTH,  // EMAIL, DATABASE, or BOTH
    metadata: { key: 'value' },           // Optional
    actionUrl: '/path',                   // Optional
    emailOptions: {                       // Optional
        ctaText: 'View',
        ctaUrl: 'https://...',
    }
})

// Bulk notifications
await notificationService.dispatchBulkNotification({
    userIds: ['id1', 'id2', 'id3'],
    type: NOTIFICATION_TYPES.SUCCESS,
    title: 'Title',
    message: 'Message',
    channel: NOTIFICATION_CHANNELS.BOTH,
})

// System-wide announcement
await notificationService.dispatchSystemNotification({
    type: NOTIFICATION_TYPES.INFO,
    title: 'System Announcement',
    message: 'Message',
    channel: NOTIFICATION_CHANNELS.DATABASE,
    batchSize: 100,  // Process 100 users at a time
})

// Manage notifications
const notifications = await notificationService.getUserNotifications(userId, {
    page: 1,
    limit: 20,
    unreadOnly: false,
})

const count = await notificationService.getUnreadNotificationCount(userId)
await notificationService.markNotificationAsRead(notificationId, userId)
await notificationService.markAllNotificationsAsRead(userId)
await notificationService.deleteNotification(notificationId, userId)
```

### 4. Queue System

**Location**: `src/services/queue/`

**Pattern**: bee-queue with Redis backend

#### Features:
- Background job processing
- Automatic retries (3 attempts by default)
- Delayed job execution
- Job progress tracking
- Queue health monitoring
- Graceful shutdown

#### Key Files:
- `index.js` - Queue initialization and job adding
- `notification.processor.js` - Notification job processor

#### Functions:
```javascript
const { addNotificationJob, getQueueStats } = require('../services/queue')

// Queue notification job
const job = await addNotificationJob({
    type: 'OTP_EMAIL',       // OTP_EMAIL, NOTIFICATION_EMAIL, WELCOME_EMAIL
    userId: 'user-id',
    email: 'user@example.com',
    otp: '123456',
}, {
    delay: 5000,            // Optional delay in ms
    timeout: 30000,         // Optional timeout in ms
    retries: 3,             // Optional retry count (default: 3)
})

// Monitor queue health
const stats = await getQueueStats()
console.log(stats.notification)  // { waiting, active, succeeded, failed, delayed }
```

#### Job Types:
- `OTP_EMAIL` - OTP verification emails
- `NOTIFICATION_EMAIL` - General notification emails
- `WELCOME_EMAIL` - Welcome emails for new users
- `DB_NOTIFICATION` - Database-only notifications (no email)

#### Queue Processor:
The notification queue processor starts automatically with the server (see `src/index.js`). It processes up to 5 jobs concurrently.

### 5. Encryption Utilities

**Location**: `src/utils/encryption.js`

**Algorithm**: AES-256-CBC with random IV

#### Features:
- Text encryption/decryption
- JSON object encryption/decryption
- SHA-256 and SHA-512 hashing
- Timing-safe hash comparison
- Random token generation
- OTP generation
- Encryption key generation

#### Functions:
```javascript
const encryption = require('../utils/encryption')

// Encrypt/decrypt text
const encrypted = encryption.encrypt('sensitive-data')
const decrypted = encryption.decrypt(encrypted)

// Encrypt/decrypt JSON
const encryptedJson = encryption.encryptJson({ key: 'value' })
const decryptedJson = encryption.decryptJson(encryptedJson)

// Hash data
const hash = encryption.hash('password')           // SHA-256
const secureHash = encryption.hashSecure('data')   // SHA-512

// Compare hashes (timing-safe)
const isValid = encryption.compareHash('password', hash, 'sha256')

// Generate tokens
const token = encryption.generateToken()           // 32-byte random token
const shortToken = encryption.generateToken(16)    // 16-byte token

// Generate OTPs
const otp = encryption.generateOtp(6)              // 6-digit OTP
const otp4 = encryption.generateOtp(4)             // 4-digit OTP

// Generate encryption key (for .env file)
const newKey = encryption.generateEncryptionKey()  // 32-byte hex key
```

## Database Models

**Location**: `prisma/schema.prisma`

### User Model
```prisma
model User {
    id            String    @id @default(uuid())
    createdAt     DateTime  @default(now())
    updatedAt     DateTime  @updatedAt

    // Basic Information
    email         String    @unique
    password      String?   // Hashed (null for OAuth users)
    name          String?
    avatar        String?

    // Status
    verified      Boolean   @default(false)
    active        Boolean   @default(true)
    lastLoginAt   DateTime?

    // Flexible metadata (store OTPs, custom data, etc.)
    metadata      Json?

    // Relationships
    refreshTokens RefreshToken[]
    notifications Notification[]
}
```

### RefreshToken Model
```prisma
model RefreshToken {
    id           String    @id @default(uuid())
    createdAt    DateTime  @default(now())
    updatedAt    DateTime  @updatedAt

    // Token tracking
    jti          String    @unique      // JWT ID
    hashedToken  String    // SHA-512 hashed
    expiresAt    DateTime
    valid        Boolean   @default(true)

    // Security tracking
    ip           String?
    userAgent    String?
    fingerprint  String?   // CAZ fingerprint

    // Relationships
    user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
    userId       String
}
```

### Notification Model
```prisma
model Notification {
    id          String    @id @default(uuid())
    createdAt   DateTime  @default(now())
    updatedAt   DateTime  @updatedAt

    // Content
    type        String    // SYSTEM, INFO, SUCCESS, WARNING, ERROR, SECURITY
    title       String
    message     String    @db.Text

    // Status
    isRead      Boolean   @default(false)
    readAt      DateTime?

    // Additional Data
    metadata    Json?     // Custom metadata
    actionUrl   String?   // Deep link URL

    // Relationships
    user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
    userId      String
}
```

## Middleware Chain

**Location**: `src/app.js`

The Express app uses the following middleware chain (in order):

1. **Request ID** - Assigns unique ID to each request
2. **Morgan** - HTTP request logging
3. **Helmet** - Security headers
4. **Compression** - Response compression
5. **CORS** - Cross-origin resource sharing
6. **JSON/URL Encoding** - Parse request bodies
7. **Cookie Parser** - Parse cookies
8. **XSS Sanitization** - Prevent XSS attacks
9. **CAZ (Client Fingerprinting)** - Device identification
10. **Routes** - API endpoints
11. **Error Handler** - Global error handling

## Rate Limiting

**Location**: `src/middlewares/rateLimiter.js`

### Available Limiters:
```javascript
const {
    authLimiter,         // 5 requests / 15 min (login, register)
    otpLimiter,          // 3 requests / 1 hour (OTP requests)
    passwordResetLimiter,// 3 requests / 1 hour (password reset)
    emailLimiter,        // 5 requests / 1 hour (email sending)
    uploadLimiter,       // 50 requests / 1 hour (file uploads)
    apiLimiter,          // 1000 requests / 15 min (general API)
} = require('../middlewares/rateLimiter')

// Usage in routes
router.post('/register', authLimiter, validate(schema), controller.register)
router.post('/send-otp', emailLimiter, validate(schema), controller.sendOtp)
```

### Key Features:
- IP-based identification (supports proxies and Cloudflare)
- Custom limits per endpoint type
- Standard headers (RateLimit-*)
- Automatic 429 responses

## Error Handling

**Location**: `src/utils/ApiError.js`, `src/middlewares/error.js`

### ApiError Class:
```javascript
const ApiError = require('../utils/ApiError')
const httpStatus = require('http-status')

// Throw operational errors
throw new ApiError(httpStatus.BAD_REQUEST, 'Invalid email or password')
throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid token')
```

### catchAsync Wrapper:
```javascript
const catchAsync = require('../utils/catchAsync')

// Wrap async route handlers (eliminates try-catch)
const myController = catchAsync(async (req, res) => {
    const result = await someAsyncOperation()
    res.json(result)
})
```

### Global Error Handler:
- Handles all errors in development and production
- Converts Prisma, Joi, and JWT errors to ApiError
- Logs errors with Winston
- Returns appropriate HTTP status codes
- Hides error details in production

## Development Workflow

### Starting Development

1. **Install dependencies**:
```bash
bun install
```

2. **Set up environment variables**:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Generate encryption key**:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Add to .env as ENCRYPTION_KEY
```

4. **Set up database**:
```bash
# Update DATABASE_URL in .env
bun run db:migrate
```

5. **Start development server**:
```bash
bun run dev
```

### Code Generation

Use Plop to generate new route modules:

```bash
bun run generate
# Select "Route Module"
# Enter module name (e.g., "products")
```

This generates:
- `routes/v1/products/products.route.js`
- `routes/v1/products/products.controller.js`
- `routes/v1/products/products.validations.js`

### Database Workflow

```bash
# Create migration
bun run db:migrate

# Deploy migrations (production)
bun run db:deploy

# Check migration status
bun run db:status

# Regenerate Prisma client
bun run db:client

# Open Prisma Studio
bun run db:studio
```

## Best Practices

### 1. **Route Organization**
- One route file per resource
- Use controller pattern (route → controller → service)
- Apply validation middleware to all routes
- Use appropriate rate limiters

### 2. **Error Handling**
- Always use `catchAsync` for async route handlers
- Throw `ApiError` for operational errors
- Let unexpected errors bubble up to global handler
- Log errors appropriately

### 3. **Authentication**
- Use `authMiddleware` for protected routes
- Validate fingerprints for sensitive operations
- Invalidate tokens on password change
- Use refresh token rotation

### 4. **Notifications**
- Use dual dispatch (email + database) for important notifications
- Queue emails for non-blocking delivery
- Use appropriate notification types
- Include action URLs for better UX

### 5. **Queue Management**
- Queue heavy operations (email, PDF generation, etc.)
- Set appropriate timeouts and retries
- Monitor queue health in production
- Handle job failures gracefully

### 6. **Security**
- Never commit `.env` files
- Rotate secrets regularly
- Use encryption for sensitive data
- Validate all user inputs
- Apply rate limiting to all public endpoints

### 7. **Performance**
- Use database indexes appropriately
- Paginate large result sets
- Use Redis caching when needed
- Monitor queue backlogs

## Configuration

### Environment Variables

See [.env.example](.env.example:1) for all available variables.

**Required**:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing key
- `SMTP_USER` - Email username
- `SMTP_PASS` - Email password
- `EMAIL_FROM` - From email address
- `ENCRYPTION_KEY` - 32-byte hex encryption key
- `REDIS_HOST` - Redis host (for queues)

**Optional**:
- Email branding variables
- Sentry DSN
- Discord webhook URL

### Configuration Access

```javascript
const config = require('../config/config')

// Environment
config.env           // 'development', 'production', 'test'
config.port          // 3000
config.tz            // 'UTC'

// Database
config.database.url  // PostgreSQL connection string

// Redis
config.redis.host
config.redis.port
config.redis.db
config.redis.password

// JWT
config.jwt.secret
config.jwt.accessExpirationMinutes
config.jwt.refreshExpirationDays

// Email
config.email.smtp.host
config.email.smtp.port
config.email.smtp.user
config.email.smtp.pass
config.email.from
config.email.branding.companyName
config.email.branding.logoUrl
config.email.branding.primaryColor
config.email.branding.supportEmail

// Encryption
config.encryption.key

// Optional
config.sentry.dsn
config.discord.webhook
```

## Testing

### Manual Testing

Use the example files in `examples/` to test each system:

```javascript
// Test email service
require('./examples/email.example').sendOtpEmail()

// Test notification service
require('./examples/notifications.example').sendSingleUserNotification('user-id')

// Test queue system
require('./examples/queues.example').monitorQueueHealth()

// Test encryption
require('./examples/encryption.example').encryptDecryptText()
```

### API Testing

Use tools like Postman, Insomnia, or curl:

```bash
# Register user
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123","name":"Test User"}'

# Login
curl -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Password123"}'

# Get notifications (with auth token)
curl http://localhost:3000/v1/notifications \
  -H "Authorization: Bearer <access-token>"
```

## Common Tasks

### Adding a New Endpoint

1. **Generate route module** (if new resource):
```bash
bun run generate
```

2. **Add validation schema**:
```javascript
// routes/v1/resource/resource.validations.js
const Joi = require('joi')

const createResource = {
    body: Joi.object().keys({
        name: Joi.string().required(),
        description: Joi.string().optional(),
    }),
}
```

3. **Add controller function**:
```javascript
// routes/v1/resource/resource.controller.js
const catchAsync = require('../../../utils/catchAsync')

const createResource = catchAsync(async (req, res) => {
    const { name, description } = req.body
    const resource = await db.resource.create({
        data: { name, description },
    })
    res.status(httpStatus.CREATED).json(resource)
})
```

4. **Add route**:
```javascript
// routes/v1/resource/resource.route.js
router.post('/', authMiddleware, validate(validations.createResource), controller.createResource)
```

5. **Register route** in `routes/v1/index.js`

### Sending a Notification

```javascript
const notificationService = require('../services/notification')

await notificationService.dispatchNotification({
    userId: user.id,
    type: 'INFO',
    title: 'New Feature',
    message: 'Check out our new dashboard!',
    channel: 'BOTH',
    actionUrl: '/dashboard',
})
```

### Queueing a Background Job

```javascript
const { addNotificationJob } = require('../services/queue')

await addNotificationJob({
    type: 'NOTIFICATION_EMAIL',
    userId: user.id,
    email: user.email,
    notificationType: 'SUCCESS',
    subject: 'Order Confirmed',
    message: 'Your order has been confirmed!',
})
```

### Storing Encrypted Data

```javascript
const encryption = require('../utils/encryption')

// Encrypt
const encrypted = encryption.encryptJson({
    ssn: '123-45-6789',
    creditCard: '4111-1111-1111-1111',
})

// Store in database
await db.user.update({
    where: { id: userId },
    data: { encryptedData: encrypted },
})

// Retrieve and decrypt
const user = await db.user.findUnique({ where: { id: userId } })
const decrypted = encryption.decryptJson(user.encryptedData)
```

## Deployment

### Production Checklist

1. ✅ Set `NODE_ENV=production` in environment
2. ✅ Use strong, unique `JWT_SECRET`
3. ✅ Use secure `ENCRYPTION_KEY` (32 bytes)
4. ✅ Configure proper SMTP credentials
5. ✅ Set up Redis for production
6. ✅ Run database migrations: `bun run db:deploy`
7. ✅ Configure Sentry for error tracking (optional)
8. ✅ Set up monitoring for queue backlogs
9. ✅ Enable HTTPS (required for secure cookies)
10. ✅ Configure CORS for your frontend domains

### Running in Production

```bash
# Using bun
bun run start

# Using PM2
pm2 start src/index.js --name "api" --interpreter bun

# Using Docker
docker-compose up -d
```

## Troubleshooting

### Queue not processing jobs
1. Check Redis connection
2. Verify queue processor started (check logs for "Notification queue processor started")
3. Check queue health: `require('./src/services/queue').getQueueStats()`

### Email not sending
1. Check SMTP credentials
2. For Gmail: Enable "App Passwords" (requires 2FA)
3. Check email service logs for errors
4. Test with ethereal.email for development

### Authentication issues
1. Verify JWT_SECRET is set
2. Check token expiration times
3. Ensure fingerprint middleware (CAZ) is running
4. Check refresh token validity in database

### Database errors
1. Run `bun run db:status` to check migrations
2. Verify DATABASE_URL is correct
3. Ensure database server is running
4. Check Prisma client is generated: `bun run db:client`

## Additional Resources

- **Examples**: See `examples/` directory for comprehensive usage examples
- **Architecture**: See [ARCHITECTURE.md](ARCHITECTURE.md:1) for system design
- **Quickstart**: See [QUICKSTART.md](QUICKSTART.md:1) for getting started guide
- **README**: See [README.md](README.md:1) for overview and features

## Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check existing documentation
- Review example files
- Read through this CLAUDE.md file

---

**Remember**: This boilerplate is designed to be **universal and extensible**. Add your application-specific logic on top of these solid foundations, but avoid modifying core systems unless absolutely necessary.
