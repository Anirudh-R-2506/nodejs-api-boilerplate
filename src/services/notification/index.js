const { db } = require('../../utils/db')
const logger = require('../../config/logger')
const ApiError = require('../../utils/ApiError')
const httpStatus = require('http-status')

/**
 * Notification Service
 *
 * Universal notification system with dual dispatch:
 * - Email notifications via notification queue
 * - Database notifications for in-app display
 *
 * This service is application-agnostic and can be used in any project.
 * No workspace or role-specific logic - purely universal notification dispatch.
 *
 * Features:
 * - Single user notifications
 * - Bulk notifications to multiple users
 * - System-wide announcements
 * - Queue-based email delivery
 * - Database persistence for in-app notifications
 */

/**
 * Notification Types
 */
const NOTIFICATION_TYPES = {
    SYSTEM: 'SYSTEM',
    INFO: 'INFO',
    SUCCESS: 'SUCCESS',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    SECURITY: 'SECURITY',
}

/**
 * Notification Channels
 */
const NOTIFICATION_CHANNELS = {
    EMAIL: 'EMAIL',
    DATABASE: 'DATABASE',
    BOTH: 'BOTH',
}

/**
 * Validate notification configuration
 * @param {Object} config - Notification configuration
 * @throws {ApiError} If configuration is invalid
 */
const validateNotificationConfig = (config) => {
    if (!config.userId && !config.userIds) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Either userId or userIds must be provided')
    }

    if (!config.type || !Object.values(NOTIFICATION_TYPES).includes(config.type)) {
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid notification type. Must be one of: ${Object.values(NOTIFICATION_TYPES).join(', ')}`)
    }

    if (!config.title) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Notification title is required')
    }

    if (!config.message) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Notification message is required')
    }

    if (config.channel && !Object.values(NOTIFICATION_CHANNELS).includes(config.channel)) {
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid channel. Must be one of: ${Object.values(NOTIFICATION_CHANNELS).join(', ')}`)
    }
}

/**
 * Create database notification for a user
 * @param {Object} params - Notification parameters
 * @param {string} params.userId - User ID
 * @param {string} params.type - Notification type
 * @param {string} params.title - Notification title
 * @param {string} params.message - Notification message
 * @param {Object} params.metadata - Additional metadata
 * @param {string} params.actionUrl - Optional action URL
 * @returns {Promise<Object>} Created notification
 */
const createDatabaseNotification = async ({ userId, type, title, message, metadata = {}, actionUrl = null }) => {
    try {
        const notification = await db.notification.create({
            data: {
                userId,
                type,
                title,
                message,
                metadata,
                actionUrl,
                isRead: false,
            },
        })

        logger.info(`Database notification created for user ${userId}`)
        return notification
    } catch (error) {
        logger.error(`Failed to create database notification for user ${userId}:`, error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to create database notification')
    }
}

/**
 * Queue email notification for sending
 * @param {Object} params - Email notification parameters
 * @param {string} params.userId - User ID
 * @param {string} params.email - User email address
 * @param {string} params.type - Notification type
 * @param {string} params.title - Email subject
 * @param {string} params.message - Email message (HTML supported)
 * @param {Object} params.emailOptions - Additional email options (ctaText, ctaUrl)
 * @returns {Promise<Object>} Queue job
 */
const queueEmailNotification = async ({ userId, email, type, title, message, emailOptions = {} }) => {
    try {
        // Import queue service dynamically to avoid circular dependencies
        const { addNotificationJob } = require('../queue')

        const job = await addNotificationJob({
            type: 'NOTIFICATION_EMAIL',
            userId,
            email,
            notificationType: type,
            subject: title,
            message,
            emailOptions,
        })

        logger.info(`Email notification queued for user ${userId}, job ID: ${job.id}`)
        return job
    } catch (error) {
        logger.error(`Failed to queue email notification for user ${userId}:`, error.message)
        // Don't throw - we want to continue even if email queueing fails
        logger.warn('Email notification will not be sent, but database notification will still be created')
        return null
    }
}

/**
 * Dispatch notification to a single user
 * @param {Object} config - Notification configuration
 * @param {string} config.userId - User ID to send notification to
 * @param {string} config.type - Notification type (SYSTEM, INFO, SUCCESS, WARNING, ERROR, SECURITY)
 * @param {string} config.title - Notification title/subject
 * @param {string} config.message - Notification message (supports HTML for email)
 * @param {string} config.channel - Delivery channel (EMAIL, DATABASE, BOTH) - defaults to BOTH
 * @param {Object} config.metadata - Additional metadata to store with database notification
 * @param {string} config.actionUrl - Optional URL for action button/link
 * @param {Object} config.emailOptions - Additional email options (ctaText, ctaUrl)
 * @returns {Promise<Object>} Result object with database notification and email job
 */
const dispatchNotification = async (config) => {
    try {
        // Validate configuration
        validateNotificationConfig(config)

        const { userId, type, title, message, channel = NOTIFICATION_CHANNELS.BOTH, metadata = {}, actionUrl = null, emailOptions = {} } = config

        // Fetch user to get email address
        const user = await db.user.findUnique({
            where: { id: userId },
            select: { email: true },
        })

        if (!user) {
            throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
        }

        const result = {
            databaseNotification: null,
            emailJob: null,
        }

        // Create database notification if channel allows
        if (channel === NOTIFICATION_CHANNELS.DATABASE || channel === NOTIFICATION_CHANNELS.BOTH) {
            result.databaseNotification = await createDatabaseNotification({
                userId,
                type,
                title,
                message,
                metadata,
                actionUrl,
            })
        }

        // Queue email notification if channel allows
        if (channel === NOTIFICATION_CHANNELS.EMAIL || channel === NOTIFICATION_CHANNELS.BOTH) {
            result.emailJob = await queueEmailNotification({
                userId,
                email: user.email,
                type,
                title,
                message,
                emailOptions,
            })
        }

        logger.info(`Notification dispatched to user ${userId} via ${channel}`)
        return result
    } catch (error) {
        if (error instanceof ApiError) throw error
        logger.error('Failed to dispatch notification:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to dispatch notification')
    }
}

/**
 * Dispatch notification to multiple users
 * @param {Object} config - Notification configuration
 * @param {string[]} config.userIds - Array of user IDs to send notification to
 * @param {string} config.type - Notification type
 * @param {string} config.title - Notification title/subject
 * @param {string} config.message - Notification message
 * @param {string} config.channel - Delivery channel (EMAIL, DATABASE, BOTH) - defaults to BOTH
 * @param {Object} config.metadata - Additional metadata
 * @param {string} config.actionUrl - Optional action URL
 * @param {Object} config.emailOptions - Additional email options
 * @returns {Promise<Object>} Result object with counts and details
 */
const dispatchBulkNotification = async (config) => {
    try {
        // Validate configuration
        if (!config.userIds || !Array.isArray(config.userIds) || config.userIds.length === 0) {
            throw new ApiError(httpStatus.BAD_REQUEST, 'userIds must be a non-empty array')
        }

        validateNotificationConfig({ ...config, userId: config.userIds[0] })

        const { userIds, type, title, message, channel = NOTIFICATION_CHANNELS.BOTH, metadata = {}, actionUrl = null, emailOptions = {} } = config

        logger.info(`Dispatching bulk notification to ${userIds.length} users`)

        const results = {
            total: userIds.length,
            successful: 0,
            failed: 0,
            details: [],
        }

        // Process notifications in parallel for better performance
        const promises = userIds.map(async (userId) => {
            try {
                const result = await dispatchNotification({
                    userId,
                    type,
                    title,
                    message,
                    channel,
                    metadata,
                    actionUrl,
                    emailOptions,
                })

                results.successful++
                results.details.push({
                    userId,
                    success: true,
                    result,
                })
            } catch (error) {
                results.failed++
                results.details.push({
                    userId,
                    success: false,
                    error: error.message,
                })
                logger.error(`Failed to dispatch notification to user ${userId}:`, error.message)
            }
        })

        await Promise.all(promises)

        logger.info(`Bulk notification completed: ${results.successful} successful, ${results.failed} failed`)
        return results
    } catch (error) {
        if (error instanceof ApiError) throw error
        logger.error('Failed to dispatch bulk notification:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to dispatch bulk notification')
    }
}

/**
 * Dispatch system-wide notification to all users
 * @param {Object} config - Notification configuration
 * @param {string} config.type - Notification type
 * @param {string} config.title - Notification title/subject
 * @param {string} config.message - Notification message
 * @param {string} config.channel - Delivery channel (EMAIL, DATABASE, BOTH) - defaults to DATABASE
 * @param {Object} config.metadata - Additional metadata
 * @param {string} config.actionUrl - Optional action URL
 * @param {Object} config.emailOptions - Additional email options
 * @param {number} config.batchSize - Number of users to process in each batch (default: 100)
 * @returns {Promise<Object>} Result object with counts
 */
const dispatchSystemNotification = async (config) => {
    try {
        validateNotificationConfig({ ...config, userId: 'system' })

        const { type, title, message, channel = NOTIFICATION_CHANNELS.DATABASE, metadata = {}, actionUrl = null, emailOptions = {}, batchSize = 100 } = config

        logger.info('Dispatching system-wide notification to all users')

        // Get total user count
        const totalUsers = await db.user.count()

        if (totalUsers === 0) {
            logger.warn('No users found for system notification')
            return { total: 0, successful: 0, failed: 0 }
        }

        logger.info(`Found ${totalUsers} users for system notification`)

        const results = {
            total: totalUsers,
            successful: 0,
            failed: 0,
        }

        // Process in batches to avoid memory issues with large user bases
        let skip = 0
        while (skip < totalUsers) {
            const users = await db.user.findMany({
                select: { id: true },
                skip,
                take: batchSize,
            })

            const userIds = users.map((user) => user.id)

            const batchResult = await dispatchBulkNotification({
                userIds,
                type,
                title,
                message,
                channel,
                metadata,
                actionUrl,
                emailOptions,
            })

            results.successful += batchResult.successful
            results.failed += batchResult.failed

            skip += batchSize

            logger.info(`Processed batch ${Math.ceil(skip / batchSize)} of ${Math.ceil(totalUsers / batchSize)}`)
        }

        logger.info(`System notification completed: ${results.successful} successful, ${results.failed} failed out of ${results.total} users`)
        return results
    } catch (error) {
        if (error instanceof ApiError) throw error
        logger.error('Failed to dispatch system notification:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to dispatch system notification')
    }
}

/**
 * Mark notification as read
 * @param {string} notificationId - Notification ID
 * @param {string} userId - User ID (for authorization)
 * @returns {Promise<Object>} Updated notification
 */
const markNotificationAsRead = async (notificationId, userId) => {
    try {
        const notification = await db.notification.findFirst({
            where: {
                id: notificationId,
                userId,
            },
        })

        if (!notification) {
            throw new ApiError(httpStatus.NOT_FOUND, 'Notification not found')
        }

        const updatedNotification = await db.notification.update({
            where: { id: notificationId },
            data: { isRead: true, readAt: new Date() },
        })

        logger.info(`Notification ${notificationId} marked as read by user ${userId}`)
        return updatedNotification
    } catch (error) {
        if (error instanceof ApiError) throw error
        logger.error('Failed to mark notification as read:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to mark notification as read')
    }
}

/**
 * Mark all notifications as read for a user
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Update result
 */
const markAllNotificationsAsRead = async (userId) => {
    try {
        const result = await db.notification.updateMany({
            where: {
                userId,
                isRead: false,
            },
            data: {
                isRead: true,
                readAt: new Date(),
            },
        })

        logger.info(`Marked ${result.count} notifications as read for user ${userId}`)
        return result
    } catch (error) {
        logger.error('Failed to mark all notifications as read:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to mark all notifications as read')
    }
}

/**
 * Get unread notification count for a user
 * @param {string} userId - User ID
 * @returns {Promise<number>} Count of unread notifications
 */
const getUnreadNotificationCount = async (userId) => {
    try {
        const count = await db.notification.count({
            where: {
                userId,
                isRead: false,
            },
        })

        return count
    } catch (error) {
        logger.error('Failed to get unread notification count:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to get unread notification count')
    }
}

/**
 * Get notifications for a user with pagination
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @param {number} options.page - Page number (default: 1)
 * @param {number} options.limit - Items per page (default: 20)
 * @param {boolean} options.unreadOnly - Only fetch unread notifications (default: false)
 * @returns {Promise<Object>} Paginated notifications
 */
const getUserNotifications = async (userId, options = {}) => {
    try {
        const { page = 1, limit = 20, unreadOnly = false } = options

        const where = {
            userId,
            ...(unreadOnly && { isRead: false }),
        }

        const [notifications, total] = await Promise.all([
            db.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            db.notification.count({ where }),
        ])

        return {
            notifications,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        }
    } catch (error) {
        logger.error('Failed to get user notifications:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to get user notifications')
    }
}

/**
 * Delete notification
 * @param {string} notificationId - Notification ID
 * @param {string} userId - User ID (for authorization)
 * @returns {Promise<Object>} Deleted notification
 */
const deleteNotification = async (notificationId, userId) => {
    try {
        const notification = await db.notification.findFirst({
            where: {
                id: notificationId,
                userId,
            },
        })

        if (!notification) {
            throw new ApiError(httpStatus.NOT_FOUND, 'Notification not found')
        }

        const deleted = await db.notification.delete({
            where: { id: notificationId },
        })

        logger.info(`Notification ${notificationId} deleted by user ${userId}`)
        return deleted
    } catch (error) {
        if (error instanceof ApiError) throw error
        logger.error('Failed to delete notification:', error.message)
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to delete notification')
    }
}

module.exports = {
    NOTIFICATION_TYPES,
    NOTIFICATION_CHANNELS,
    dispatchNotification,
    dispatchBulkNotification,
    dispatchSystemNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getUnreadNotificationCount,
    getUserNotifications,
    deleteNotification,
}
