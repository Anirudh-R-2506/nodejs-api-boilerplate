/**
 * Server Entry Point
 *
 * This file initializes and starts the HTTP server.
 * It handles server startup, graceful shutdown, and error handling.
 */

const app = require('./app')
const config = require('./config/config')
const logger = require('./config/logger')
const { startNotificationProcessor } = require('./services/queue/notification.processor')
const { closeQueues } = require('./services/queue')

// Set timezone
process.env.TZ = config.tz

const PORT = config.port

let server

// Start server and queue processors
try {
    server = app.listen(PORT, () => {
        logger.info(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║          🚀 Node.js API Server Started                    ║
║                                                            ║
║          Environment: ${config.env.padEnd(36)}     ║
║          Port: ${String(PORT).padEnd(43)}     ║
║          Timezone: ${config.tz.padEnd(40)}     ║
║                                                            ║
║          Ready to accept requests!                        ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
        `)

        // Start queue processors
        startNotificationProcessor()
    })
} catch (error) {
    logger.error('Error starting server:', error)
    process.exit(1)
}

/**
 * Graceful Shutdown Handler
 * Closes server, queue processors, and database connections before exiting
 */
const exitHandler = async () => {
    logger.info('Shutting down server...')

    try {
        // Close queue processors
        await closeQueues()

        // Close server
        if (server) {
            server.close(() => {
                logger.info('Server closed')
                process.exit(0)
            })

            // Force close after 10 seconds
            setTimeout(() => {
                logger.error('Forced shutdown after timeout')
                process.exit(1)
            }, 10000)
        } else {
            process.exit(0)
        }
    } catch (error) {
        logger.error('Error during shutdown:', error)
        process.exit(1)
    }
}

/**
 * Unexpected Error Handler
 * Logs error and initiates graceful shutdown
 */
const unexpectedErrorHandler = (error) => {
    logger.error('Unexpected error:', error)
    exitHandler()
}

// Register error handlers
process.on('uncaughtException', unexpectedErrorHandler)
process.on('unhandledRejection', unexpectedErrorHandler)

// Register shutdown handlers
process.on('SIGTERM', () => {
    logger.info('SIGTERM received')
    exitHandler()
})

process.on('SIGINT', () => {
    logger.info('SIGINT received')
    exitHandler()
})
