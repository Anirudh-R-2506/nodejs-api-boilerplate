/**
 * Notification Service Usage Examples
 *
 * This file demonstrates how to use the notification service for dispatching notifications.
 * The notification service supports:
 * - Single user notifications (email + database)
 * - Bulk notifications to multiple users
 * - System-wide announcements
 * - Database-only or email-only notifications
 */

const notificationService = require('../src/services/notification')
const { NOTIFICATION_TYPES, NOTIFICATION_CHANNELS } = notificationService

// ============================================
// Example 1: Send Notification to Single User
// ============================================
async function sendSingleUserNotification(userId) {
    try {
        const result = await notificationService.dispatchNotification({
            userId: userId,
            type: NOTIFICATION_TYPES.INFO,
            title: 'New Feature Available',
            message: 'We have added a new feature to your dashboard. Check it out!',
            channel: NOTIFICATION_CHANNELS.BOTH, // Both email and database
            actionUrl: '/features/new',
            emailOptions: {
                ctaText: 'Explore Now',
                ctaUrl: 'https://yourapp.com/features/new',
            },
        })

        console.log('Notification sent:', {
            databaseNotification: result.databaseNotification?.id,
            emailJobId: result.emailJob?.id,
        })
    } catch (error) {
        console.error('Failed to send notification:', error.message)
    }
}

// ============================================
// Example 2: Send Database-Only Notification
// ============================================
async function sendDatabaseNotification(userId) {
    try {
        const result = await notificationService.dispatchNotification({
            userId: userId,
            type: NOTIFICATION_TYPES.SUCCESS,
            title: 'Profile Updated',
            message: 'Your profile has been updated successfully.',
            channel: NOTIFICATION_CHANNELS.DATABASE, // Database only
            metadata: {
                profileSection: 'personal-info',
                updatedFields: ['name', 'avatar'],
            },
        })

        console.log('Database notification created:', result.databaseNotification.id)
    } catch (error) {
        console.error('Failed to create notification:', error.message)
    }
}

// ============================================
// Example 3: Send Email-Only Notification
// ============================================
async function sendEmailNotification(userId) {
    try {
        const result = await notificationService.dispatchNotification({
            userId: userId,
            type: NOTIFICATION_TYPES.WARNING,
            title: 'Payment Method Expiring Soon',
            message: 'Your payment method will expire in 7 days. Please update it to avoid service interruption.',
            channel: NOTIFICATION_CHANNELS.EMAIL, // Email only
            emailOptions: {
                ctaText: 'Update Payment Method',
                ctaUrl: 'https://yourapp.com/billing',
            },
        })

        console.log('Email notification queued:', result.emailJob?.id)
    } catch (error) {
        console.error('Failed to send email notification:', error.message)
    }
}

// ============================================
// Example 4: Send Bulk Notifications
// ============================================
async function sendBulkNotifications(userIds) {
    try {
        const result = await notificationService.dispatchBulkNotification({
            userIds: userIds,
            type: NOTIFICATION_TYPES.INFO,
            title: 'Scheduled Maintenance',
            message: 'Our platform will undergo scheduled maintenance on Sunday, 2AM-4AM UTC. Services may be temporarily unavailable.',
            channel: NOTIFICATION_CHANNELS.BOTH,
            metadata: {
                maintenanceDate: '2024-01-15',
                duration: '2 hours',
            },
            emailOptions: {
                ctaText: 'View Details',
                ctaUrl: 'https://yourapp.com/maintenance',
            },
        })

        console.log('Bulk notification results:', {
            total: result.total,
            successful: result.successful,
            failed: result.failed,
        })
    } catch (error) {
        console.error('Failed to send bulk notifications:', error.message)
    }
}

// ============================================
// Example 5: Send System-Wide Announcement
// ============================================
async function sendSystemAnnouncement() {
    try {
        const result = await notificationService.dispatchSystemNotification({
            type: NOTIFICATION_TYPES.INFO,
            title: 'New Privacy Policy',
            message: 'We have updated our privacy policy. Please review the changes.',
            channel: NOTIFICATION_CHANNELS.DATABASE, // Usually database for system announcements
            actionUrl: '/legal/privacy',
            batchSize: 100, // Process 100 users at a time
        })

        console.log('System notification sent to all users:', {
            total: result.total,
            successful: result.successful,
            failed: result.failed,
        })
    } catch (error) {
        console.error('Failed to send system notification:', error.message)
    }
}

// ============================================
// Example 6: Different Notification Types
// ============================================
async function demonstrateNotificationTypes(userId) {
    // SYSTEM notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.SYSTEM,
        title: 'System Update',
        message: 'The system has been updated with new features and improvements.',
        channel: NOTIFICATION_CHANNELS.DATABASE,
    })

    // INFO notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.INFO,
        title: 'Tip of the Day',
        message: 'Did you know? You can use keyboard shortcuts to navigate faster.',
        channel: NOTIFICATION_CHANNELS.DATABASE,
    })

    // SUCCESS notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Task Completed',
        message: 'Your export has been completed successfully.',
        channel: NOTIFICATION_CHANNELS.BOTH,
        actionUrl: '/exports/123',
    })

    // WARNING notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.WARNING,
        title: 'Unusual Activity Detected',
        message: 'We detected unusual activity on your account. Please verify recent actions.',
        channel: NOTIFICATION_CHANNELS.BOTH,
        actionUrl: '/security/activity',
    })

    // ERROR notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.ERROR,
        title: 'Sync Failed',
        message: 'Failed to sync your data. Please try again or contact support.',
        channel: NOTIFICATION_CHANNELS.DATABASE,
    })

    // SECURITY notification
    await notificationService.dispatchNotification({
        userId,
        type: NOTIFICATION_TYPES.SECURITY,
        title: 'New Device Login',
        message: 'Your account was accessed from a new device. If this was not you, please secure your account.',
        channel: NOTIFICATION_CHANNELS.BOTH,
        actionUrl: '/security/devices',
    })
}

// ============================================
// Example 7: Managing Notifications
// ============================================
async function manageNotifications(userId) {
    // Get user notifications (paginated)
    const notifications = await notificationService.getUserNotifications(userId, {
        page: 1,
        limit: 20,
        unreadOnly: false,
    })
    console.log('User notifications:', notifications)

    // Get unread count
    const unreadCount = await notificationService.getUnreadNotificationCount(userId)
    console.log('Unread notifications:', unreadCount)

    // Mark single notification as read
    if (notifications.notifications.length > 0) {
        const notificationId = notifications.notifications[0].id
        await notificationService.markNotificationAsRead(notificationId, userId)
        console.log('Notification marked as read')
    }

    // Mark all notifications as read
    const result = await notificationService.markAllNotificationsAsRead(userId)
    console.log(`Marked ${result.count} notifications as read`)

    // Delete notification
    if (notifications.notifications.length > 0) {
        const notificationId = notifications.notifications[0].id
        await notificationService.deleteNotification(notificationId, userId)
        console.log('Notification deleted')
    }
}

// ============================================
// Usage in Your Controllers
// ============================================

/**
 * Example: Notify user when their order is shipped
 */
async function notifyOrderShipped(order) {
    await notificationService.dispatchNotification({
        userId: order.userId,
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Order Shipped',
        message: `Your order #${order.id} has been shipped and will arrive in 2-3 business days.`,
        channel: NOTIFICATION_CHANNELS.BOTH,
        metadata: {
            orderId: order.id,
            trackingNumber: order.trackingNumber,
        },
        actionUrl: `/orders/${order.id}`,
        emailOptions: {
            ctaText: 'Track Order',
            ctaUrl: `https://yourapp.com/orders/${order.id}/track`,
        },
    })
}

/**
 * Example: Notify admins of critical errors
 */
async function notifyAdminsOfCriticalError(error, adminUserIds) {
    await notificationService.dispatchBulkNotification({
        userIds: adminUserIds,
        type: NOTIFICATION_TYPES.ERROR,
        title: 'Critical System Error',
        message: `A critical error occurred: ${error.message}`,
        channel: NOTIFICATION_CHANNELS.BOTH,
        metadata: {
            errorType: error.name,
            errorStack: error.stack,
            timestamp: new Date().toISOString(),
        },
        actionUrl: '/admin/errors',
    })
}

/**
 * Example: Announce new feature to all users
 */
async function announceNewFeature(featureName, featureDescription) {
    await notificationService.dispatchSystemNotification({
        type: NOTIFICATION_TYPES.INFO,
        title: `New Feature: ${featureName}`,
        message: featureDescription,
        channel: NOTIFICATION_CHANNELS.DATABASE,
        actionUrl: '/features/new',
        batchSize: 100,
    })
}

// ============================================
// Run Examples (uncomment to test)
// ============================================

// Uncomment to run examples (replace with actual user IDs):
// sendSingleUserNotification('user-id-123')
// sendDatabaseNotification('user-id-123')
// sendEmailNotification('user-id-123')
// sendBulkNotifications(['user-id-1', 'user-id-2', 'user-id-3'])
// sendSystemAnnouncement()
// demonstrateNotificationTypes('user-id-123')
// manageNotifications('user-id-123')

module.exports = {
    sendSingleUserNotification,
    sendDatabaseNotification,
    sendEmailNotification,
    sendBulkNotifications,
    sendSystemAnnouncement,
    demonstrateNotificationTypes,
    manageNotifications,
    notifyOrderShipped,
    notifyAdminsOfCriticalError,
    announceNewFeature,
}
