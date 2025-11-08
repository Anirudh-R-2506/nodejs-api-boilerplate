/**
 * Email Service Usage Examples
 *
 * This file demonstrates how to use the email service for sending various types of emails.
 * The email service supports:
 * - Basic emails
 * - OTP verification emails
 * - Notification emails (with types: INFO, SUCCESS, WARNING, ERROR)
 * - Welcome emails
 * - Custom templated emails
 */

const emailService = require('../src/services/email')

// ============================================
// Example 1: Send Basic Email
// ============================================
async function sendBasicEmail() {
    try {
        const result = await emailService.sendEmail(
            'user@example.com',
            'Welcome to Our Platform',
            'Thank you for joining us! We are excited to have you on board.'
        )
        console.log('Email sent:', result.messageId)
    } catch (error) {
        console.error('Failed to send email:', error.message)
    }
}

// ============================================
// Example 2: Send OTP Verification Email
// ============================================
async function sendOtpEmail() {
    try {
        const otp = '123456' // Generate using encryption.generateOtp(6)
        const result = await emailService.sendOtp('user@example.com', otp)
        console.log('OTP email sent:', result.messageId)
    } catch (error) {
        console.error('Failed to send OTP:', error.message)
    }
}

// ============================================
// Example 3: Send Notification Emails
// ============================================
async function sendNotificationEmails() {
    // INFO notification
    try {
        await emailService.sendNotificationEmail(
            'user@example.com',
            'New Feature Available',
            'We have added dark mode to your dashboard. Check it out in settings!',
            {
                type: 'INFO',
                ctaText: 'View Settings',
                ctaUrl: 'https://yourapp.com/settings',
            }
        )
        console.log('INFO notification sent')
    } catch (error) {
        console.error('Failed to send INFO notification:', error.message)
    }

    // SUCCESS notification
    try {
        await emailService.sendNotificationEmail(
            'user@example.com',
            'Payment Successful',
            'Your payment of $49.99 has been processed successfully.',
            {
                type: 'SUCCESS',
                ctaText: 'View Receipt',
                ctaUrl: 'https://yourapp.com/receipts/12345',
            }
        )
        console.log('SUCCESS notification sent')
    } catch (error) {
        console.error('Failed to send SUCCESS notification:', error.message)
    }

    // WARNING notification
    try {
        await emailService.sendNotificationEmail(
            'user@example.com',
            'Account Security Warning',
            'We detected a login from a new device. If this was not you, please secure your account immediately.',
            {
                type: 'WARNING',
                ctaText: 'Secure Account',
                ctaUrl: 'https://yourapp.com/security',
            }
        )
        console.log('WARNING notification sent')
    } catch (error) {
        console.error('Failed to send WARNING notification:', error.message)
    }

    // ERROR notification
    try {
        await emailService.sendNotificationEmail(
            'user@example.com',
            'Payment Failed',
            'Your recent payment could not be processed. Please update your payment method.',
            {
                type: 'ERROR',
                ctaText: 'Update Payment',
                ctaUrl: 'https://yourapp.com/billing',
            }
        )
        console.log('ERROR notification sent')
    } catch (error) {
        console.error('Failed to send ERROR notification:', error.message)
    }
}

// ============================================
// Example 4: Send Welcome Email
// ============================================
async function sendWelcomeEmail() {
    try {
        const userData = {
            name: 'John Doe',
            email: 'john@example.com',
        }
        const result = await emailService.sendWelcomeEmail('john@example.com', userData)
        console.log('Welcome email sent:', result.messageId)
    } catch (error) {
        console.error('Failed to send welcome email:', error.message)
    }
}

// ============================================
// Example 5: Send Custom Templated Email
// ============================================
async function sendCustomTemplatedEmail() {
    try {
        const result = await emailService.sendTemplatedEmail({
            to: 'user@example.com',
            template: 'notification', // Can be 'otp', 'notification', or 'welcome'
            subject: 'Custom Notification',
            context: {
                subject: 'Custom Notification',
                message: 'This is a custom notification message with HTML support!',
                type: 'INFO',
                ctaText: 'Learn More',
                ctaUrl: 'https://yourapp.com/learn',
            },
        })
        console.log('Custom templated email sent:', result.messageId)
    } catch (error) {
        console.error('Failed to send custom email:', error.message)
    }
}

// ============================================
// Usage in Your Controllers
// ============================================

/**
 * Example: Sending welcome email on user registration
 */
async function onUserRegistration(user) {
    // Send welcome email asynchronously (non-blocking)
    emailService
        .sendWelcomeEmail(user.email, {
            name: user.name,
            email: user.email,
        })
        .catch((error) => {
            console.error('Failed to send welcome email:', error.message)
        })
}

/**
 * Example: Sending OTP for email verification
 */
async function sendVerificationOtp(user, otp) {
    try {
        await emailService.sendOtp(user.email, otp)
        console.log('Verification OTP sent to', user.email)
    } catch (error) {
        console.error('Failed to send verification OTP:', error.message)
        throw new Error('Failed to send verification email')
    }
}

/**
 * Example: Sending notification on important events
 */
async function notifyUserOfSecurityEvent(user, event) {
    await emailService.sendNotificationEmail(
        user.email,
        'Security Alert',
        `A security event occurred on your account: ${event.description}`,
        {
            type: 'WARNING',
            ctaText: 'Review Activity',
            ctaUrl: `https://yourapp.com/security/activity/${event.id}`,
        }
    )
}

// ============================================
// Run Examples (uncomment to test)
// ============================================

// Uncomment to run examples:
// sendBasicEmail()
// sendOtpEmail()
// sendNotificationEmails()
// sendWelcomeEmail()
// sendCustomTemplatedEmail()

module.exports = {
    sendBasicEmail,
    sendOtpEmail,
    sendNotificationEmails,
    sendWelcomeEmail,
    sendCustomTemplatedEmail,
    onUserRegistration,
    sendVerificationOtp,
    notifyUserOfSecurityEvent,
}
