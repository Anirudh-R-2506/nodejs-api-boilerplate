const nodemailer = require('nodemailer')
const config = require('../../config/config')
const logger = require('../../config/logger')
const ejs = require('ejs')
const fs = require('fs')
const path = require('path')

/**
 * Email Service
 *
 * Universal email service with template support.
 * Easily rebrandable through config.email.branding settings.
 *
 * Supports:
 * - Gmail SMTP
 * - AWS SES (optional)
 * - EJS templates with automatic branding
 * - HTML + text fallback
 */

// Load email templates
const otpTemplate = fs.readFileSync(path.resolve(__dirname, 'templates/otp.ejs'), 'utf-8')
const notificationTemplate = fs.readFileSync(path.resolve(__dirname, 'templates/notification.ejs'), 'utf-8')
const welcomeTemplate = fs.readFileSync(path.resolve(__dirname, 'templates/welcome.ejs'), 'utf-8')

// Create email transporter
const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: config.email.smtp.user,
        pass: config.email.smtp.pass,
    },
})

// Verify connection on startup (except in test environment)
if (config.env !== 'test') {
    transport
        .verify()
        .then(() => logger.info('✓ Email service connected'))
        .catch((err) => logger.warn('Email service connection failed:', err.message))
}

/**
 * Get branding context for email templates
 * @returns {Object} Branding configuration
 */
const getBrandingContext = () => {
    return {
        companyName: config.email.branding.companyName,
        logoUrl: config.email.branding.logoUrl,
        primaryColor: config.email.branding.primaryColor,
        supportEmail: config.email.branding.supportEmail,
        year: new Date().getFullYear(),
    }
}

/**
 * Send basic email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} text - Plain text content
 * @returns {Promise} - Nodemailer result
 */
const sendEmail = async (to, subject, text) => {
    try {
        const msg = { from: config.email.from, to, subject, text }
        logger.info(`Sending email to ${to}`)
        const result = await transport.sendMail(msg)
        logger.info(`Email sent successfully to ${to}, messageId: ${result.messageId}`)
        return result
    } catch (error) {
        logger.error(`Failed to send email to ${to}:`, error.message)
        throw error
    }
}

/**
 * Send OTP verification email
 * @param {string} to - Recipient email
 * @param {string} otp - One-time password (6 digits)
 * @returns {Promise} - Nodemailer result
 */
const sendOtp = async (to, otp) => {
    try {
        const context = {
            ...getBrandingContext(),
            otp,
        }

        const msg = {
            from: config.email.from,
            to,
            subject: `${config.email.branding.companyName} - OTP Verification`,
            text: `Your OTP is: ${otp}. This code will expire in 10 minutes.`,
            html: ejs.render(otpTemplate, context),
        }

        logger.info(`Sending OTP email to ${to}`)
        const result = await transport.sendMail(msg)
        logger.info(`OTP email sent successfully to ${to}, messageId: ${result.messageId}`)
        return result
    } catch (error) {
        logger.error(`Failed to send OTP email to ${to}:`, error.message)
        throw error
    }
}

/**
 * Send notification email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} message - Email message (supports HTML)
 * @param {Object} options - Additional options
 * @param {string} options.type - Notification type (INFO, SUCCESS, WARNING, ERROR)
 * @param {string} options.ctaText - Call-to-action button text
 * @param {string} options.ctaUrl - Call-to-action button URL
 * @returns {Promise} - Nodemailer result
 */
const sendNotificationEmail = async (to, subject, message, options = {}) => {
    try {
        const context = {
            ...getBrandingContext(),
            subject,
            message,
            type: options.type || 'INFO',
            ctaText: options.ctaText,
            ctaUrl: options.ctaUrl,
        }

        const msg = {
            from: config.email.from,
            to,
            subject,
            text: message.replace(/<[^>]*>/g, ''), // Strip HTML for text version
            html: ejs.render(notificationTemplate, context),
        }

        logger.info(`Sending notification email to ${to}`)
        const result = await transport.sendMail(msg)
        logger.info(`Notification email sent successfully to ${to}, messageId: ${result.messageId}`)
        return result
    } catch (error) {
        logger.error(`Failed to send notification email to ${to}:`, error.message)
        throw error
    }
}

/**
 * Send welcome email to new users
 * @param {string} to - Recipient email
 * @param {Object} userData - User data
 * @param {string} userData.name - User's name
 * @param {string} userData.email - User's email
 * @returns {Promise} - Nodemailer result
 */
const sendWelcomeEmail = async (to, userData) => {
    try {
        const context = {
            ...getBrandingContext(),
            userName: userData.name || 'there',
            userEmail: userData.email,
        }

        const msg = {
            from: config.email.from,
            to,
            subject: `Welcome to ${config.email.branding.companyName}!`,
            text: `Welcome to ${config.email.branding.companyName}, ${context.userName}! We're excited to have you on board.`,
            html: ejs.render(welcomeTemplate, context),
        }

        logger.info(`Sending welcome email to ${to}`)
        const result = await transport.sendMail(msg)
        logger.info(`Welcome email sent successfully to ${to}, messageId: ${result.messageId}`)
        return result
    } catch (error) {
        logger.error(`Failed to send welcome email to ${to}:`, error.message)
        throw error
    }
}

/**
 * Send templated email with custom context
 * @param {Object} params - Email parameters
 * @param {string} params.to - Recipient email
 * @param {string} params.template - Template name (otp, notification, welcome)
 * @param {Object} params.context - Template context variables
 * @param {string} params.subject - Custom subject (optional, falls back to context.subject)
 * @returns {Promise} - Nodemailer result
 */
const sendTemplatedEmail = async ({ to, template, context, subject: customSubject }) => {
    try {
        let templateContent
        let subject = customSubject || context.subject || `${config.email.branding.companyName} Notification`

        // Select template
        switch (template) {
            case 'otp':
                templateContent = otpTemplate
                subject = subject || `${config.email.branding.companyName} - OTP Verification`
                break
            case 'notification':
                templateContent = notificationTemplate
                break
            case 'welcome':
                templateContent = welcomeTemplate
                subject = subject || `Welcome to ${config.email.branding.companyName}!`
                break
            default:
                templateContent = notificationTemplate
        }

        // Merge branding context
        const fullContext = {
            ...getBrandingContext(),
            ...context,
        }

        const msg = {
            from: config.email.from,
            to,
            subject,
            html: ejs.render(templateContent, fullContext),
        }

        logger.info(`Sending templated email (${template}) to ${to}`)
        const result = await transport.sendMail(msg)
        logger.info(`Templated email sent successfully to ${to}, messageId: ${result.messageId}`)
        return result
    } catch (error) {
        logger.error(`Failed to send templated email to ${to}:`, error.message)
        throw error
    }
}

module.exports = {
    transport,
    sendEmail,
    sendOtp,
    sendNotificationEmail,
    sendWelcomeEmail,
    sendTemplatedEmail,
}
