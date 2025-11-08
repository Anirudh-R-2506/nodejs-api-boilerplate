const Queue = require('bee-queue')
const config = require('../../config/config')
const logger = require('../../config/logger')

/**
 * Queue System
 *
 * Redis-backed job queue using bee-queue for background processing.
 * Handles asynchronous tasks like email sending and notifications.
 *
 * Features:
 * - Redis-backed persistence
 * - Automatic retries on failure
 * - Job progress tracking
 * - Memory-efficient processing
 * - Graceful shutdown
 */

// Queue configuration
const queueConfig = {
    redis: {
        host: config.redis.host,
        port: config.redis.port,
        db: config.redis.db,
        ...(config.redis.password && { password: config.redis.password }),
    },
    isWorker: true,
    getEvents: true,
    sendEvents: true,
    storeJobs: true,
    ensureScripts: true,
    activateDelayedJobs: true,
    removeOnSuccess: true,
    removeOnFailure: false,
}

/**
 * Notification Queue
 * Handles email and database notifications
 */
const notificationQueue = new Queue('notifications', queueConfig)

// Queue event listeners
notificationQueue.on('ready', () => {
    logger.info('✓ Notification queue ready')
})

notificationQueue.on('error', (err) => {
    logger.error('Notification queue error:', err.message)
})

notificationQueue.on('succeeded', (job, result) => {
    logger.info(`Notification job ${job.id} succeeded`)
})

notificationQueue.on('failed', (job, err) => {
    logger.error(`Notification job ${job.id} failed:`, err.message)
})

notificationQueue.on('retrying', (job, err) => {
    logger.warn(`Notification job ${job.id} retrying after error:`, err.message)
})

/**
 * Add notification job to queue
 * @param {Object} data - Job data
 * @param {string} data.type - Job type (OTP_EMAIL, NOTIFICATION_EMAIL, WELCOME_EMAIL, DB_NOTIFICATION)
 * @param {Object} options - Job options
 * @returns {Promise<Object>} Job instance
 */
const addNotificationJob = async (data, options = {}) => {
    try {
        const job = notificationQueue.createJob(data)

        // Set job options
        if (options.delay) {
            job.delayUntil(Date.now() + options.delay)
        }

        if (options.timeout) {
            job.timeout(options.timeout)
        }

        if (options.retries !== undefined) {
            job.retries(options.retries)
        } else {
            job.retries(3) // Default 3 retries
        }

        await job.save()

        logger.info(`Notification job ${job.id} added to queue: ${data.type}`)
        return job
    } catch (error) {
        logger.error('Failed to add notification job to queue:', error.message)
        throw error
    }
}

/**
 * Get queue health statistics
 * @returns {Promise<Object>} Queue statistics
 */
const getQueueStats = async () => {
    try {
        const [jobCounts] = await Promise.all([notificationQueue.checkHealth()])

        return {
            notification: jobCounts,
        }
    } catch (error) {
        logger.error('Failed to get queue stats:', error.message)
        throw error
    }
}

/**
 * Close all queues gracefully
 * @returns {Promise<void>}
 */
const closeQueues = async () => {
    try {
        logger.info('Closing queues...')
        await notificationQueue.close(10000) // 10 second timeout
        logger.info('✓ Queues closed')
    } catch (error) {
        logger.error('Failed to close queues:', error.message)
        throw error
    }
}

module.exports = {
    notificationQueue,
    addNotificationJob,
    getQueueStats,
    closeQueues,
}
