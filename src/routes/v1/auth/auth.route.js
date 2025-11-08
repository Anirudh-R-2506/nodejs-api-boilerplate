/**
 * Auth Router
 *
 * Authentication endpoints: register, login, refresh, logout, email verification, password reset
 */

const express = require('express')
const authController = require('./auth.controller')
const validate = require('../../../middlewares/validate')
const {
    loginSchema,
    registerSchema,
    refreshSchema,
    logoutSchema,
    sendVerificationOtpSchema,
    verifyEmailSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} = require('./auth.validations')
const authMiddleware = require('../../../middlewares/auth')
const { authLimiter, emailLimiter } = require('../../../middlewares/rateLimiter')

const router = express.Router()

// Public routes (with rate limiting)
router.post('/register', authLimiter, validate(registerSchema), authController.register)
router.post('/login', authLimiter, validate(loginSchema), authController.login)
router.post('/refresh', validate(refreshSchema), authController.refresh)

// Email verification routes (with email-specific rate limiting)
router.post('/send-verification-otp', emailLimiter, validate(sendVerificationOtpSchema), authController.sendVerificationOtp)
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), authController.verifyEmail)

// Password reset routes (with email-specific rate limiting)
router.post('/forgot-password', emailLimiter, validate(forgotPasswordSchema), authController.forgotPassword)
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword)

// Protected routes (require authentication)
router.use(authMiddleware)
router.post('/logout', validate(logoutSchema), authController.logout)

module.exports = router
