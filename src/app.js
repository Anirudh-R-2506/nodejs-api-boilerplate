/**
 * Express Application Setup
 *
 * This file configures the Express application with all necessary middleware,
 * security settings, and route handlers.
 *
 * Middleware execution order is critical for proper functionality.
 */

const express = require('express')
const helmet = require('helmet')
const { xss } = require('express-xss-sanitizer')
const compression = require('compression')
const cors = require('cors')
const httpStatus = require('http-status')
const config = require('./config/config')
const morgan = require('./config/morgan')
const { authLimiter } = require('./middlewares/rateLimiter')
const { requestIdMiddleware } = require('./middlewares/requestId')
const caz = require('./middlewares/caz')
const cookieParser = require('cookie-parser')
const passport = require('passport')
const logger = require('./config/logger')
require('./config/passport') // Ensure passport configuration is loaded
const rootRoute = require('./routes/rootRoute')
const routesV1 = require('./routes/v1')
const { errorConverter, errorHandler } = require('./middlewares/error')
const ApiError = require('./utils/ApiError')
const path = require('path')

const app = express()

// Global app metadata
global.APP_START_TIME = new Date()
global.APP_VERSION = '1.0.0'

// Allowed CORS domains
global.CORS_DOMAINS = ['https://example.com', 'https://app.example.com']

if (config.env === 'development') {
    logger.info('======== Development Mode ========')
    global.CORS_DOMAINS.push('http://localhost:3000')
    global.CORS_DOMAINS.push('http://localhost:3001')
    global.CORS_DOMAINS.push('http://localhost:3355')
}

// Trust proxy when behind reverse proxy (Nginx, Cloudflare, etc.)
if (config.env === 'production') {
    app.set('trust proxy', true)
}

// HTTP request logging (skip in test environment)
if (config.env !== 'test') {
    app.use(morgan.successHandler)
    app.use(morgan.errorHandler)
}

// Security HTTP headers
app.use(helmet())

// CORS configuration
app.use(
    cors({
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-User-Fingerprint'],
        exposedHeaders: ['X-Request-Id', 'X-CAZ'],
        origin: function (origin, callback) {
            // Allow requests with no origin (mobile apps, curl, etc.)
            if (!origin) {
                return callback(null, true)
            }

            // Check exact match
            if (global.CORS_DOMAINS.indexOf(origin) !== -1) {
                return callback(null, true)
            }

            // In development, allow localhost with any port
            if (config.env === 'development' && origin.startsWith('http://localhost:')) {
                return callback(null, true)
            }

            // Not allowed
            callback(new Error('Not allowed by CORS'))
        },
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        preflightContinue: false,
        credentials: true,
    })
)

// XSS sanitization
app.use(xss())

// Static files
app.use(express.static(path.join(__dirname, 'public')))

// Parse JSON request body
app.use(express.json())

// Parse URL-encoded request body
app.use(express.urlencoded({ extended: true }))

// Gzip compression
app.use(compression())

// Cookie parser
app.use(cookieParser())

// Passport authentication
app.use(passport.initialize())

// Custom middlewares
app.use(caz()) // Client fingerprinting
app.use(requestIdMiddleware) // Request ID tracking

// Trust proxy (for getting correct IP behind reverse proxy)
app.set('trust proxy', true)

// API routes
app.use('/', rootRoute)
app.use('/v1', routesV1)

// 404 handler - catch all unknown routes
app.use((_req, _res, next) => {
    next(new ApiError(httpStatus.NOT_FOUND, 'Not found'))
})

// Error handling middleware
app.use(errorConverter)
app.use(errorHandler)

module.exports = app
