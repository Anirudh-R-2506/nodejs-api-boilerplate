const rateLimit = require('express-rate-limit')

/**
 * Rate Limiting Configurations
 *
 * Different rate limiters for different endpoint types.
 * Uses client IP for identification (works behind proxies via trust proxy setting).
 */

/**
 * Authentication endpoints rate limiter
 * Prevents brute force attacks on login endpoints
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 requests per window
    message: 'Too many authentication attempts, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        // Support Cloudflare and other proxy headers
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

/**
 * OTP request rate limiter
 * Prevents OTP spam
 */
const otpLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 OTP requests per hour
    message: 'Too many OTP requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

/**
 * Password reset rate limiter
 * Prevents password reset abuse
 */
const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 password resets per hour
    message: 'Too many password reset requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

/**
 * Email sending rate limiter
 * Prevents email spam (combines OTP and password reset)
 */
const emailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 email requests per hour
    message: 'Too many email requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

/**
 * File upload rate limiter
 * Prevents upload abuse
 */
const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // 50 uploads per hour
    message: 'Too many upload requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

/**
 * General API rate limiter
 * Prevents API abuse
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests per window
    message: 'Too many requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        return req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip
    },
})

module.exports = {
    authLimiter,
    otpLimiter,
    passwordResetLimiter,
    emailLimiter,
    uploadLimiter,
    apiLimiter,
}
