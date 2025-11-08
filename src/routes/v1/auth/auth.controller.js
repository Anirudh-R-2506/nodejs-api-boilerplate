/**
 * Auth Controller
 *
 * Handles user authentication: login, register, refresh, logout
 * Enhanced with email verification and password reset functionality
 */

const catchAsync = require('../../../utils/catchAsync')
const ApiError = require('../../../utils/ApiError')
const httpStatus = require('http-status')
const { db } = require('../../../utils/db')
const { generateTokens, addRefreshTokenToWhitelist } = require('../../../utils/jwt')
const { hashToken } = require('../../../utils/hashToken')
const { generateOtp, generateToken } = require('../../../utils/encryption')
const { addNotificationJob } = require('../../../services/queue')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const config = require('../../../config/config')
const { v4: uuidv4 } = require('uuid')

/**
 * Register new user
 * POST /v1/auth/register
 */
const register = catchAsync(async (req, res) => {
    const { email, password, name } = req.body

    // Check if user already exists
    const existingUser = await db.user.findUnique({
        where: { email },
    })

    if (existingUser) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Email already registered')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    const user = await db.user.create({
        data: {
            email,
            password: hashedPassword,
            name,
        },
        select: {
            id: true,
            email: true,
            name: true,
            verified: true,
            createdAt: true,
        },
    })

    // Generate tokens
    const jti = uuidv4()
    const tokens = generateTokens({ user, jti, caz: req.caz })

    // Add refresh token to whitelist
    await addRefreshTokenToWhitelist({
        jti,
        refreshToken: tokens.refreshToken,
        userId: user.id,
        caz: req.caz,
        ip: req.caz.ip,
    })

    // Send welcome email (non-blocking)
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

    res.status(httpStatus.CREATED).json({
        user,
        tokens,
    })
})

/**
 * Login user
 * POST /v1/auth/login
 */
const login = catchAsync(async (req, res) => {
    const { email, password } = req.body

    // Find user
    const user = await db.user.findUnique({
        where: { email },
    })

    if (!user || !user.password) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password')
    }

    // Check if user is active
    if (!user.active) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Account is disabled')
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password')
    }

    // Update last login
    await db.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    })

    // Generate tokens
    const jti = uuidv4()
    const tokens = generateTokens({ user, jti, caz: req.caz })

    // Add refresh token to whitelist
    await addRefreshTokenToWhitelist({
        jti,
        refreshToken: tokens.refreshToken,
        userId: user.id,
        caz: req.caz,
        ip: req.caz.ip,
    })

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user

    res.json({
        user: userWithoutPassword,
        tokens,
    })
})

/**
 * Refresh access token
 * POST /v1/auth/refresh
 */
const refresh = catchAsync(async (req, res) => {
    const { refreshToken } = req.body

    // Verify refresh token
    let payload
    try {
        payload = jwt.verify(refreshToken, config.jwt.secret)
    } catch (error) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid refresh token')
    }

    // Find refresh token in whitelist
    const hashedToken = hashToken(refreshToken)
    const savedToken = await db.refreshToken.findUnique({
        where: { hashedToken },
        include: { user: true },
    })

    if (!savedToken || !savedToken.valid) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid refresh token')
    }

    // Validate fingerprint
    if (savedToken.fingerprint !== req.caz.fp) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid refresh token')
    }

    // Check expiration
    if (savedToken.expiresAt < new Date()) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'Refresh token expired')
    }

    // Invalidate old refresh token
    await db.refreshToken.update({
        where: { id: savedToken.id },
        data: { valid: false },
    })

    // Generate new tokens
    const jti = uuidv4()
    const tokens = generateTokens({ user: savedToken.user, jti, caz: req.caz })

    // Add new refresh token to whitelist
    await addRefreshTokenToWhitelist({
        jti,
        refreshToken: tokens.refreshToken,
        userId: savedToken.user.id,
        caz: req.caz,
        ip: req.caz.ip,
    })

    res.json({ tokens })
})

/**
 * Logout user
 * POST /v1/auth/logout
 */
const logout = catchAsync(async (req, res) => {
    const { refreshToken } = req.body

    if (refreshToken) {
        // Invalidate refresh token
        const hashedToken = hashToken(refreshToken)
        await db.refreshToken.updateMany({
            where: {
                hashedToken,
                userId: req.user.id,
            },
            data: {
                valid: false,
            },
        })
    }

    res.json({ message: 'Logged out successfully' })
})

/**
 * Send email verification OTP
 * POST /v1/auth/send-verification-otp
 */
const sendVerificationOtp = catchAsync(async (req, res) => {
    const { email } = req.body

    // Find user
    const user = await db.user.findUnique({
        where: { email },
    })

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
    }

    if (user.verified) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Email already verified')
    }

    // Generate OTP
    const otp = generateOtp(6)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Store OTP in user metadata
    await db.user.update({
        where: { id: user.id },
        data: {
            metadata: {
                verificationOtp: otp,
                verificationOtpExpiresAt: expiresAt.toISOString(),
            },
        },
    })

    // Send OTP email
    await addNotificationJob({
        type: 'OTP_EMAIL',
        userId: user.id,
        email: user.email,
        otp,
    })

    res.json({
        message: 'Verification OTP sent to your email',
    })
})

/**
 * Verify email with OTP
 * POST /v1/auth/verify-email
 */
const verifyEmail = catchAsync(async (req, res) => {
    const { email, otp } = req.body

    // Find user
    const user = await db.user.findUnique({
        where: { email },
    })

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
    }

    if (user.verified) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Email already verified')
    }

    // Get OTP from metadata
    const metadata = user.metadata || {}
    const storedOtp = metadata.verificationOtp
    const expiresAt = metadata.verificationOtpExpiresAt

    if (!storedOtp || !expiresAt) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'No verification OTP found. Please request a new one.')
    }

    // Check expiration
    if (new Date() > new Date(expiresAt)) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'OTP has expired. Please request a new one.')
    }

    // Verify OTP
    if (storedOtp !== otp) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Invalid OTP')
    }

    // Update user as verified
    await db.user.update({
        where: { id: user.id },
        data: {
            verified: true,
            metadata: {
                ...metadata,
                verificationOtp: null,
                verificationOtpExpiresAt: null,
            },
        },
    })

    res.json({
        message: 'Email verified successfully',
    })
})

/**
 * Send password reset OTP
 * POST /v1/auth/forgot-password
 */
const forgotPassword = catchAsync(async (req, res) => {
    const { email } = req.body

    // Find user
    const user = await db.user.findUnique({
        where: { email },
    })

    if (!user) {
        // Don't reveal that user doesn't exist for security
        res.json({
            message: 'If an account with that email exists, a password reset OTP has been sent',
        })
        return
    }

    // Generate OTP
    const otp = generateOtp(6)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Store OTP in user metadata
    const metadata = user.metadata || {}
    await db.user.update({
        where: { id: user.id },
        data: {
            metadata: {
                ...metadata,
                passwordResetOtp: otp,
                passwordResetOtpExpiresAt: expiresAt.toISOString(),
            },
        },
    })

    // Send OTP email
    await addNotificationJob({
        type: 'OTP_EMAIL',
        userId: user.id,
        email: user.email,
        otp,
    })

    res.json({
        message: 'If an account with that email exists, a password reset OTP has been sent',
    })
})

/**
 * Reset password with OTP
 * POST /v1/auth/reset-password
 */
const resetPassword = catchAsync(async (req, res) => {
    const { email, otp, newPassword } = req.body

    // Find user
    const user = await db.user.findUnique({
        where: { email },
    })

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
    }

    // Get OTP from metadata
    const metadata = user.metadata || {}
    const storedOtp = metadata.passwordResetOtp
    const expiresAt = metadata.passwordResetOtpExpiresAt

    if (!storedOtp || !expiresAt) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'No password reset OTP found. Please request a new one.')
    }

    // Check expiration
    if (new Date() > new Date(expiresAt)) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'OTP has expired. Please request a new one.')
    }

    // Verify OTP
    if (storedOtp !== otp) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Invalid OTP')
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    // Update password and clear OTP
    await db.user.update({
        where: { id: user.id },
        data: {
            password: hashedPassword,
            metadata: {
                ...metadata,
                passwordResetOtp: null,
                passwordResetOtpExpiresAt: null,
            },
        },
    })

    // Invalidate all refresh tokens for security
    await db.refreshToken.updateMany({
        where: { userId: user.id },
        data: { valid: false },
    })

    res.json({
        message: 'Password reset successfully. Please log in with your new password.',
    })
})

module.exports = {
    register,
    login,
    refresh,
    logout,
    sendVerificationOtp,
    verifyEmail,
    forgotPassword,
    resetPassword,
}
