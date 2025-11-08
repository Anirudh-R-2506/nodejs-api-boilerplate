/**
 * Queue System Usage Examples
 *
 * This file demonstrates how to use the queue system for background job processing.
 * The queue system uses bee-queue with Redis for reliable job processing.
 *
 * Features:
 * - Automatic retries (3 attempts by default)
 * - Job progress tracking
 * - Delayed job execution
 * - Queue health monitoring
 */

const { addNotificationJob, getQueueStats } = require('../src/services/queue')

// ============================================
// Example 1: Queue OTP Email
// ============================================
async function queueOtpEmail(userId, email, otp) {
    try {
        const job = await addNotificationJob({
            type: 'OTP_EMAIL',
            userId: userId,
            email: email,
            otp: otp,
        })

        console.log('OTP email job queued:', job.id)
        return job
    } catch (error) {
        console.error('Failed to queue OTP email:', error.message)
        throw error
    }
}

// ============================================
// Example 2: Queue Notification Email
// ============================================
async function queueNotificationEmail(userId, email, subject, message, options = {}) {
    try {
        const job = await addNotificationJob({
            type: 'NOTIFICATION_EMAIL',
            userId: userId,
            email: email,
            notificationType: options.type || 'INFO',
            subject: subject,
            message: message,
            emailOptions: {
                ctaText: options.ctaText,
                ctaUrl: options.ctaUrl,
            },
        })

        console.log('Notification email job queued:', job.id)
        return job
    } catch (error) {
        console.error('Failed to queue notification email:', error.message)
        throw error
    }
}

// ============================================
// Example 3: Queue Welcome Email
// ============================================
async function queueWelcomeEmail(userId, email, userData) {
    try {
        const job = await addNotificationJob({
            type: 'WELCOME_EMAIL',
            userId: userId,
            email: email,
            userData: userData,
        })

        console.log('Welcome email job queued:', job.id)
        return job
    } catch (error) {
        console.error('Failed to queue welcome email:', error.message)
        throw error
    }
}

// ============================================
// Example 4: Queue Job with Delay
// ============================================
async function queueDelayedEmail(userId, email, delayMs) {
    try {
        const job = await addNotificationJob(
            {
                type: 'NOTIFICATION_EMAIL',
                userId: userId,
                email: email,
                notificationType: 'INFO',
                subject: 'Reminder',
                message: 'This is a delayed reminder email.',
            },
            {
                delay: delayMs, // Delay in milliseconds
            }
        )

        console.log(`Email job queued with ${delayMs}ms delay:`, job.id)
        return job
    } catch (error) {
        console.error('Failed to queue delayed email:', error.message)
        throw error
    }
}

// ============================================
// Example 5: Queue Job with Custom Retries
// ============================================
async function queueEmailWithCustomRetries(userId, email) {
    try {
        const job = await addNotificationJob(
            {
                type: 'NOTIFICATION_EMAIL',
                userId: userId,
                email: email,
                notificationType: 'INFO',
                subject: 'Important Notification',
                message: 'This email will retry up to 5 times if it fails.',
            },
            {
                retries: 5, // Custom retry count
                timeout: 30000, // 30 second timeout
            }
        )

        console.log('Email job queued with custom retries:', job.id)
        return job
    } catch (error) {
        console.error('Failed to queue email:', error.message)
        throw error
    }
}

// ============================================
// Example 6: Monitor Queue Health
// ============================================
async function monitorQueueHealth() {
    try {
        const stats = await getQueueStats()
        console.log('Queue Statistics:', stats)

        /*
         * Stats will include information like:
         * - waiting: Number of jobs waiting to be processed
         * - active: Number of jobs currently being processed
         * - succeeded: Number of successfully completed jobs
         * - failed: Number of failed jobs
         * - delayed: Number of delayed jobs
         * - newestJob: Timestamp of newest job
         */

        return stats
    } catch (error) {
        console.error('Failed to get queue stats:', error.message)
        throw error
    }
}

// ============================================
// Example 7: Batch Queue Multiple Jobs
// ============================================
async function batchQueueEmails(users) {
    try {
        const jobs = await Promise.all(
            users.map((user) =>
                addNotificationJob({
                    type: 'NOTIFICATION_EMAIL',
                    userId: user.id,
                    email: user.email,
                    notificationType: 'INFO',
                    subject: 'Batch Notification',
                    message: `Hello ${user.name}, this is a batch notification!`,
                })
            )
        )

        console.log(`Queued ${jobs.length} email jobs`)
        return jobs
    } catch (error) {
        console.error('Failed to batch queue emails:', error.message)
        throw error
    }
}

// ============================================
// Usage in Your Controllers
// ============================================

/**
 * Example: Queue welcome email on user registration
 */
async function onUserRegistered(user) {
    // Queue welcome email (non-blocking)
    addNotificationJob({
        type: 'WELCOME_EMAIL',
        userId: user.id,
        email: user.email,
        userData: {
            name: user.name,
            email: user.email,
        },
    }).catch((error) => {
        console.error('Failed to queue welcome email:', error.message)
    })

    console.log('Welcome email queued for', user.email)
}

/**
 * Example: Queue OTP with expiration tracking
 */
async function sendVerificationOtp(user, otp, expiresInMinutes = 10) {
    try {
        await addNotificationJob({
            type: 'OTP_EMAIL',
            userId: user.id,
            email: user.email,
            otp: otp,
        })

        console.log(`OTP sent to ${user.email}, expires in ${expiresInMinutes} minutes`)
    } catch (error) {
        console.error('Failed to send OTP:', error.message)
        throw new Error('Failed to send verification email')
    }
}

/**
 * Example: Queue reminder email with delay
 */
async function scheduleReminderEmail(user, reminderDate, message) {
    const now = new Date()
    const delay = new Date(reminderDate) - now

    if (delay > 0) {
        await addNotificationJob(
            {
                type: 'NOTIFICATION_EMAIL',
                userId: user.id,
                email: user.email,
                notificationType: 'INFO',
                subject: 'Reminder',
                message: message,
            },
            {
                delay: delay,
            }
        )

        console.log(`Reminder scheduled for ${reminderDate}`)
    } else {
        console.error('Reminder date must be in the future')
    }
}

/**
 * Example: Queue order confirmation emails for multiple orders
 */
async function sendOrderConfirmations(orders) {
    const jobs = await Promise.all(
        orders.map((order) =>
            addNotificationJob({
                type: 'NOTIFICATION_EMAIL',
                userId: order.userId,
                email: order.userEmail,
                notificationType: 'SUCCESS',
                subject: 'Order Confirmation',
                message: `Your order #${order.id} has been confirmed and will be processed soon.`,
                emailOptions: {
                    ctaText: 'View Order',
                    ctaUrl: `https://yourapp.com/orders/${order.id}`,
                },
            })
        )
    )

    console.log(`Queued ${jobs.length} order confirmation emails`)
    return jobs
}

/**
 * Example: Periodic queue health monitoring
 */
function startQueueMonitoring(intervalMinutes = 5) {
    setInterval(async () => {
        try {
            const stats = await getQueueStats()
            console.log('[Queue Monitor]', new Date().toISOString(), stats)

            // Alert if queue is backed up
            if (stats.notification.waiting > 100) {
                console.warn('⚠️  Queue backlog detected:', stats.notification.waiting, 'waiting jobs')
            }

            // Alert if many jobs are failing
            if (stats.notification.failed > 50) {
                console.error('❌ High failure rate:', stats.notification.failed, 'failed jobs')
            }
        } catch (error) {
            console.error('Queue monitoring error:', error.message)
        }
    }, intervalMinutes * 60 * 1000)

    console.log(`Queue monitoring started (every ${intervalMinutes} minutes)`)
}

// ============================================
// Run Examples (uncomment to test)
// ============================================

// Uncomment to run examples:
// queueOtpEmail('user-123', 'user@example.com', '123456')
// queueNotificationEmail('user-123', 'user@example.com', 'Test', 'This is a test')
// queueWelcomeEmail('user-123', 'user@example.com', { name: 'John', email: 'john@example.com' })
// queueDelayedEmail('user-123', 'user@example.com', 60000) // 1 minute delay
// monitorQueueHealth()
// startQueueMonitoring(5) // Monitor every 5 minutes

module.exports = {
    queueOtpEmail,
    queueNotificationEmail,
    queueWelcomeEmail,
    queueDelayedEmail,
    queueEmailWithCustomRetries,
    monitorQueueHealth,
    batchQueueEmails,
    onUserRegistered,
    sendVerificationOtp,
    scheduleReminderEmail,
    sendOrderConfirmations,
    startQueueMonitoring,
}
