# Node.js API Boilerplate

A **production-grade, universal Node.js REST API boilerplate** with complete authentication, notification, queue, and email systems. Built with Express, Prisma, JWT, bee-queue, and comprehensive security middleware. **Drop it into any project and start building immediately.**

## 🎯 Features

### Core Features
- ✅ **JWT Authentication** with fingerprint validation (prevents token sharing)
- ✅ **Email Verification** with OTP system
- ✅ **Password Reset** with OTP system
- ✅ **Refresh Token System** with database whitelist and rotation
- ✅ **Email Service** - Nodemailer with beautiful, rebrandable EJS templates
- ✅ **Notification System** - Dual dispatch (email + database) with types
- ✅ **Queue System** - bee-queue with Redis for background job processing
- ✅ **Encryption Utilities** - AES-256-CBC encryption, hashing, OTP/token generation
- ✅ **Request Validation** using Joi schemas
- ✅ **Error Handling** with custom error classes and centralized handlers
- ✅ **Security** - Helmet, CORS, XSS protection, comprehensive rate limiting
- ✅ **Database ORM** - Prisma 6 with PostgreSQL
- ✅ **Logging** - Winston with Morgan HTTP logging and request ID tracking
- ✅ **Code Generation** - Plop.js for scaffolding new endpoints
- ✅ **Fingerprinting** - CAZ middleware for device tracking

### Security Features
- **Helmet** - Secure HTTP headers
- **CORS** - Dynamic origin validation
- **XSS Protection** - Request sanitization
- **Rate Limiting** - Multiple limiters (auth, email, upload, API)
- **Device Fingerprinting** - Prevents token sharing across devices
- **Password Hashing** - bcryptjs with salting
- **Token Whitelisting** - Refresh token revocation support
- **AES-256-CBC Encryption** - Secure data encryption with random IV
- **Timing-Safe Hash Comparison** - Prevents timing attacks

### Developer Experience
- **Hot Reload** - Bun runtime with hot module reloading
- **Code Generation** - Generate complete route modules with one command
- **Type Safety** - Joi validation for all inputs
- **Error Tracking** - Request ID tracking for debugging
- **Clean Architecture** - Modular structure with separation of concerns
- **Comprehensive Examples** - Example files for every major system
- **AI-Friendly Documentation** - Detailed CLAUDE.md for AI coding assistants
- **Production Ready** - Battle-tested patterns from real applications

## 📁 Project Structure

```
node_boilerplate/
├── src/
│   ├── config/
│   │   ├── config.js          # Environment configuration
│   │   ├── logger.js          # Winston logging setup
│   │   ├── morgan.js          # HTTP request logging
│   │   └── passport.js        # JWT strategy
│   ├── middlewares/
│   │   ├── auth.js            # JWT authentication
│   │   ├── caz.js             # Client fingerprinting
│   │   ├── error.js           # Error handling
│   │   ├── rateLimiter.js     # Rate limiting (6 limiters)
│   │   ├── requestId.js       # Request ID tracking
│   │   └── validate.js        # Joi validation
│   ├── routes/v1/
│   │   ├── auth/              # Authentication + email verification
│   │   ├── users/             # User management endpoints
│   │   ├── notifications/     # Notification management
│   │   └── index.js           # Route registry
│   ├── services/
│   │   ├── email/             # Email service with templates
│   │   │   ├── index.js       # Email functions
│   │   │   └── templates/     # EJS email templates
│   │   ├── notification/      # Notification dispatcher
│   │   │   └── index.js       # Notification service
│   │   └── queue/             # Background job processing
│   │       ├── index.js       # Queue setup
│   │       └── notification.processor.js
│   ├── utils/
│   │   ├── ApiError.js        # Custom error class
│   │   ├── catchAsync.js      # Async error wrapper
│   │   ├── db.js              # Prisma client
│   │   ├── jwt.js             # Token generation
│   │   ├── encryption.js      # AES-256 encryption utilities
│   │   ├── hashToken.js       # SHA-512 token hashing
│   │   └── pick.js            # Object property picker
│   ├── app.js                 # Express app setup
│   └── index.js               # Server entry point
├── prisma/
│   └── schema.prisma          # Database schema (User, RefreshToken, Notification)
├── examples/                  # Usage examples
│   ├── email.example.js       # Email service examples
│   ├── notifications.example.js
│   ├── queues.example.js      # Queue system examples
│   └── encryption.example.js  # Encryption utilities examples
├── templates/                 # Plop code generation templates
├── .env.example               # Environment variables template
├── CLAUDE.md                  # AI coding assistant guide
├── ARCHITECTURE.md            # System architecture documentation
├── QUICKSTART.md              # Quick start guide
├── package.json
└── plopfile.js               # Code generator config
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Using Bun (recommended)
bun install

# Or using npm
npm install
```

### 2. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Generate secure keys
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

echo "JWT_SECRET=$JWT_SECRET" >> .env
echo "ENCRYPTION_KEY=$ENCRYPTION_KEY" >> .env

# Edit .env and set:
# - DATABASE_URL (PostgreSQL connection string)
# - REDIS_HOST (default: localhost)
# - SMTP credentials (for email sending)
# - Email branding (company name, logo, colors)
```

### 3. Set Up Database

```bash
# Generate Prisma client
bun run db:client

# Run database migrations
bun run db:migrate

# (Optional) Open Prisma Studio to view database
bun run db:studio
```

### 4. Start Server

```bash
# Development mode (with hot reload)
bun run dev

# Production mode
bun run start
```

The API will be running at `http://localhost:3000`

## 📚 API Endpoints

### Health Check
```
GET /              # API status
GET /health        # Health check
```

### Authentication
```
POST /v1/auth/register               # Register new user (sends welcome email)
POST /v1/auth/login                  # Login
POST /v1/auth/refresh                # Refresh access token
POST /v1/auth/logout                 # Logout (protected)
POST /v1/auth/send-verification-otp  # Send email verification OTP
POST /v1/auth/verify-email           # Verify email with OTP
POST /v1/auth/forgot-password        # Send password reset OTP
POST /v1/auth/reset-password         # Reset password with OTP
```

### Users (Protected)
```
GET    /v1/users/me         # Get current user profile
GET    /v1/users            # Get all users (paginated)
GET    /v1/users/:id        # Get user by ID
PATCH  /v1/users/:id        # Update user
DELETE /v1/users/:id        # Delete user (soft delete)
```

### Notifications (Protected)
```
GET    /v1/notifications              # Get user notifications (paginated)
GET    /v1/notifications/unread-count # Get unread notification count
POST   /v1/notifications/:id/read     # Mark notification as read
POST   /v1/notifications/read-all     # Mark all notifications as read
DELETE /v1/notifications/:id          # Delete notification
```

## 🔐 Authentication Flow

### 1. Register/Login
```bash
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "Password123",
    "name": "John Doe"
  }'
```

Response:
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

### 2. Access Protected Endpoints
```bash
curl http://localhost:3000/v1/users/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 3. Refresh Token
```bash
curl -X POST http://localhost:3000/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "YOUR_REFRESH_TOKEN"
  }'
```

## 🛠️ Code Generation

Generate a complete new endpoint with controller, route, and validations:

```bash
bun run generate
```

This will:
1. Prompt for endpoint name (e.g., "posts", "comments")
2. Generate three files:
   - `{name}.controller.js` - Business logic
   - `{name}.route.js` - Route definitions
   - `{name}.validations.js` - Joi schemas
3. Automatically register the route in `src/routes/v1/index.js`

## 🔒 Security Features Explained

### 1. Device Fingerprinting (CAZ)
Every request generates a unique fingerprint based on:
- IP address
- User agent
- Accept headers
- DNT (Do Not Track)
- Language preferences

This fingerprint is stored with JWTs and validated on each request to prevent token sharing across devices.

### 2. Token Whitelisting
Refresh tokens are hashed (SHA-512) and stored in the database. This allows:
- Token revocation (logout)
- Tracking active sessions
- Security auditing

### 3. Rate Limiting
Multiple rate limiters protect different endpoints:
- **Auth endpoints**: 5 attempts per 15 minutes
- **OTP requests**: 3 per hour
- **Password resets**: 3 per hour
- **General API**: 1000 requests per 15 minutes

### 4. Input Validation
All inputs are validated using Joi schemas before reaching controllers:
- Type checking
- Format validation (email, UUID, etc.)
- Custom validators (password strength)
- Automatic sanitization

## 📧 Email System

### Features
- **Beautiful Templates** - Responsive EJS templates for OTP, notifications, and welcome emails
- **Rebrandable** - Configure company name, logo, colors via environment variables
- **Multiple Types** - INFO, SUCCESS, WARNING, ERROR notification emails
- **Gmail SMTP** - Works out of the box with Gmail App Passwords
- **AWS SES Support** - Ready for production with AWS SES

### Usage
```javascript
const emailService = require('./src/services/email')

// Send OTP
await emailService.sendOtp('user@example.com', '123456')

// Send notification
await emailService.sendNotificationEmail(
    'user@example.com',
    'Payment Successful',
    'Your payment has been processed.',
    { type: 'SUCCESS', ctaText: 'View Receipt', ctaUrl: 'https://...' }
)

// Send welcome email
await emailService.sendWelcomeEmail('user@example.com', { name: 'John', email: 'john@example.com' })
```

See [examples/email.example.js](examples/email.example.js) for more examples.

## 🔔 Notification System

### Features
- **Dual Dispatch** - Send notifications via email + database simultaneously
- **Channel Selection** - Choose EMAIL, DATABASE, or BOTH
- **Notification Types** - SYSTEM, INFO, SUCCESS, WARNING, ERROR, SECURITY
- **Bulk Notifications** - Send to multiple users at once
- **System Announcements** - Broadcast to all users
- **Action URLs** - Deep linking support

### Usage
```javascript
const notificationService = require('./src/services/notification')

// Single user notification
await notificationService.dispatchNotification({
    userId: 'user-id',
    type: 'INFO',
    title: 'New Feature',
    message: 'Check out our new dashboard!',
    channel: 'BOTH',  // EMAIL, DATABASE, or BOTH
    actionUrl: '/dashboard',
})

// Bulk notification
await notificationService.dispatchBulkNotification({
    userIds: ['id1', 'id2', 'id3'],
    type: 'SUCCESS',
    title: 'Maintenance Complete',
    message: 'All systems are back online.',
    channel: 'BOTH',
})
```

See [examples/notifications.example.js](examples/notifications.example.js) for more examples.

## ⚙️ Queue System

### Features
- **bee-queue** - Redis-backed job queue for reliable processing
- **Automatic Retries** - 3 retry attempts by default
- **Delayed Jobs** - Schedule jobs for future execution
- **Concurrent Processing** - Process up to 5 jobs simultaneously
- **Health Monitoring** - Queue statistics and health checks

### Usage
```javascript
const { addNotificationJob } = require('./src/services/queue')

// Queue email job
await addNotificationJob({
    type: 'NOTIFICATION_EMAIL',
    userId: 'user-id',
    email: 'user@example.com',
    subject: 'Order Shipped',
    message: 'Your order is on the way!',
})

// Queue with delay
await addNotificationJob(data, { delay: 60000 })  // 1 minute delay

// Monitor queue health
const { getQueueStats } = require('./src/services/queue')
const stats = await getQueueStats()
console.log(stats.notification)  // { waiting, active, succeeded, failed }
```

See [examples/queues.example.js](examples/queues.example.js) for more examples.

## 🔐 Encryption Utilities

### Features
- **AES-256-CBC** - Secure encryption with random IV
- **JSON Support** - Encrypt/decrypt entire objects
- **Hashing** - SHA-256 and SHA-512 hashing
- **Timing-Safe Comparison** - Prevents timing attacks
- **Token Generation** - Cryptographically secure random tokens
- **OTP Generation** - Numeric OTP codes (4, 6, 8 digits)

### Usage
```javascript
const encryption = require('./src/utils/encryption')

// Encrypt/decrypt
const encrypted = encryption.encrypt('sensitive-data')
const decrypted = encryption.decrypt(encrypted)

// Encrypt JSON
const encryptedJson = encryption.encryptJson({ ssn: '123-45-6789' })
const decryptedJson = encryption.decryptJson(encryptedJson)

// Hash and compare
const hash = encryption.hash('password')
const isValid = encryption.compareHash('password', hash, 'sha256')

// Generate OTP
const otp = encryption.generateOtp(6)  // 6-digit OTP
```

See [examples/encryption.example.js](examples/encryption.example.js) for more examples.

## 📝 Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| NODE_ENV | Yes | - | Environment (development/production/test) |
| PORT | No | 3000 | Server port |
| TZ | No | UTC | Timezone |
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| REDIS_HOST | No | localhost | Redis host |
| REDIS_PORT | No | 6379 | Redis port |
| REDIS_DB | No | 0 | Redis database number |
| REDIS_PASSWORD | No | - | Redis password |
| JWT_SECRET | Yes | - | JWT signing secret |
| JWT_ACCESS_EXPIRATION_MINUTES | No | 30 | Access token expiration |
| JWT_REFRESH_EXPIRATION_DAYS | No | 30 | Refresh token expiration |
| SMTP_HOST | No | smtp.gmail.com | SMTP server for emails |
| SMTP_PORT | No | 587 | SMTP port |
| SMTP_USER | Yes | - | SMTP username/email |
| SMTP_PASS | Yes | - | SMTP password (Gmail App Password) |
| EMAIL_FROM | Yes | - | From email address |
| EMAIL_COMPANY_NAME | No | MyApp | Company name for email templates |
| EMAIL_LOGO_URL | No | - | Logo URL for email templates |
| EMAIL_PRIMARY_COLOR | No | #007bff | Primary color for email templates |
| EMAIL_SUPPORT_EMAIL | No | - | Support email address |
| ENCRYPTION_KEY | Yes | - | 32-byte hex encryption key |
| SENTRY_DSN | No | - | Sentry error tracking |
| DISCORD_WEBHOOK | No | - | Discord webhook for notifications |

## 🗄️ Database Schema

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
  user         User      @relation(...)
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
  user        User      @relation(...)
  userId      String
}
```

## 🧪 Adding New Endpoints

### Method 1: Using Code Generator (Recommended)
```bash
bun run generate
# Follow prompts
```

### Method 2: Manual Creation
1. Create directory in `src/routes/v1/{name}/`
2. Create three files:
   - `{name}.controller.js`
   - `{name}.route.js`
   - `{name}.validations.js`
3. Register route in `src/routes/v1/index.js`

## 📊 Logging

### Development
- Colorized console output
- Debug level logging
- Full stack traces

### Production
- JSON formatted logs
- Info level logging
- Error tracking with Sentry (optional)

### Request Tracking
Every request gets a unique UUID accessible via:
- `req.requestId` in controllers
- `X-Request-Id` response header
- Logs for correlation

## 🚢 Deployment

### Environment Setup
```bash
# Set NODE_ENV to production
export NODE_ENV=production

# Set strong JWT secret
export JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

# Configure database
export DATABASE_URL=postgresql://user:pass@host:5432/db
```

### Run Migrations
```bash
bun run db:deploy
```

### Start Server
```bash
bun run start
```

### Using PM2 (Process Manager)
```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start src/index.js --name api

# View logs
pm2 logs api

# Restart
pm2 restart api
```

## 🔧 Common Tasks

### Generate Prisma Client After Schema Changes
```bash
bun run db:client
```

### Create New Migration
```bash
bun run db:migrate
```

### Check Migration Status
```bash
bun run db:status
```

### Format Code
```bash
bun run format
```

## 🎯 Best Practices

1. **Never commit .env files** - Use .env.example as template
2. **Use strong JWT secrets** - Generate random 32+ byte strings
3. **Enable HTTPS in production** - Update CORS and cookie settings
4. **Set up error tracking** - Configure Sentry for production
5. **Use environment variables** - Never hardcode secrets
6. **Validate all inputs** - Use Joi schemas for every endpoint
7. **Handle errors properly** - Use ApiError class for operational errors
8. **Log with context** - Include request ID in all logs
9. **Rate limit aggressively** - Protect auth endpoints
10. **Keep dependencies updated** - Regular security updates

## 📄 License

MIT

## 🤝 Contributing

Feel free to customize this boilerplate for your needs!

## 📞 Support

For issues or questions, please open an issue in the repository.

---

**Built with ❤️ for rapid API development**
