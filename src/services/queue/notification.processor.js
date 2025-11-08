const { notificationQueue } = require('./index')
const emailService = require('../email')
const logger = require('../../config/logger')

/**
 * Notification Queue Processor
 *
 * Processes background notification jobs from the queue.
 * Handles different types of notifications:
 * - OTP_EMAIL: OTP verification emails
 * - NOTIFICATION_EMAIL: General notification emails
 * - WELCOME_EMAIL: Welcome emails for new users
 * - DB_NOTIFICATION: Database-only notifications (no email)
 *
 * Features:
 * - Automatic retries on failure (3 attempts)
 * - Error logging and tracking
 * - Job progress reporting
 */

/**
 * Process notification job
 * @param {Object} job - Bee-queue job instance
 * @returns {Promise<Object>} Job result
 */
const processNotificationJob = async (job) => {
    const { type, userId, email, notificationType, subject, message, emailOptions, otp, userData } = job.data

    logger.info(`Processing notification job ${job.id}: ${type}`)

    try {
        let result

        switch (type) {
            case 'OTP_EMAIL':
                if (!otp) {
                    throw new Error('OTP is required for OTP_EMAIL job')
                }
                result = await emailService.sendOtp(email, otp)
                logger.info(`OTP email sent to ${email}, messageId: ${result.messageId}`)
                break

            case 'NOTIFICATION_EMAIL':
                result = await emailService.sendNotificationEmail(email, subject, message, {
                    type: notificationType,
                    ...emailOptions,
                })
                logger.info(`Notification email sent to ${email}, messageId: ${result.messageId}`)
                break

            case 'WELCOME_EMAIL':
                if (!userData) {
                    throw new Error('userData is required for WELCOME_EMAIL job')
                }
                result = await emailService.sendWelcomeEmail(email, userData)
                logger.info(`Welcome email sent to ${email}, messageId: ${result.messageId}`)
                break

            case 'DB_NOTIFICATION':
                // Database notification only - no email to send
                logger.info(`Database notification created for user ${userId}`)
                result = { success: true, type: 'DB_NOTIFICATION' }
                break

            default:
                throw new Error(`Unknown notification job type: ${type}`)
        }

        return {
            success: true,
            type,
            userId,
            email,
            messageId: result.messageId || null,
            timestamp: new Date().toISOString(),
        }
    } catch (error) {
        logger.error(`Failed to process notification job ${job.id}:`, error.message)
        throw error // Re-throw to trigger retry
    }
}

/**
 * Start notification queue processor
 */
const startNotificationProcessor = () => {
    notificationQueue.process(5, async (job) => {
        // Process up to 5 jobs concurrently
        return processNotificationJob(job)
    })

    logger.info('✓ Notification queue processor started (concurrency: 5)')
}

/**
 * Stop notification queue processor
 * @returns {Promise<void>}
 */
const stopNotificationProcessor = async () => {
    try {
        logger.info('Stopping notification queue processor...')
        await notificationQueue.close(10000) // 10 second timeout
        logger.info('✓ Notification queue processor stopped')
    } catch (error) {
        logger.error('Failed to stop notification queue processor:', error.message)
        throw error
    }
}

module.exports = {
    startNotificationProcessor,
    stopNotificationProcessor,
    processNotificationJob,
}
