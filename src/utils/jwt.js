const jwt = require('jsonwebtoken')
const config = require('../config/config')
const { db } = require('./db')
const { hashToken } = require('./hashToken')

/**
 * JWT Token Management
 *
 * Handles creation of access and refresh tokens with fingerprint validation.
 * Implements token whitelisting for refresh tokens to enable revocation.
 */

const jwtEnv = config.jwt

/**
 * Generate Access Token
 * @param {Object} params - Token parameters
 * @param {Object} params.user - User object with id
 * @param {Object} params.caz - Client fingerprint data
 * @returns {string} - JWT access token
 */
function generateAccessToken({ user, caz }) {
    return jwt.sign({ userId: user.id, fp: caz.fp }, jwtEnv.secret, {
        expiresIn: `${jwtEnv.accessExpirationMinutes}m`,
    })
}

/**
 * Generate Refresh Token
 * @param {Object} params - Token parameters
 * @param {Object} params.user - User object with id
 * @param {string} params.jti - JWT ID for token tracking
 * @param {Object} params.caz - Client fingerprint data
 * @returns {string} - JWT refresh token
 */
function generateRefreshToken({ user, jti, caz }) {
    return jwt.sign({ userId: user.id, jti, fp: caz.fp }, jwtEnv.secret, {
        expiresIn: `${jwtEnv.refreshExpirationDays}d`,
    })
}

/**
 * Generate Both Access and Refresh Tokens
 * @param {Object} params - Token parameters
 * @returns {Object} - Object containing both tokens
 */
function generateTokens({ user, jti, caz }) {
    const accessToken = generateAccessToken({ user, caz })
    const refreshToken = generateRefreshToken({ user, jti, caz })

    return {
        accessToken,
        refreshToken,
    }
}

/**
 * Add Refresh Token to Whitelist
 * Stores hashed refresh token in database for validation and revocation
 *
 * @param {Object} params - Token whitelist parameters
 * @param {string} params.jti - JWT ID
 * @param {string} params.refreshToken - Refresh token to hash and store
 * @param {string} params.userId - User ID
 * @param {Object} params.caz - Client fingerprint data
 * @param {string} params.ip - Client IP address
 * @returns {Promise} - Prisma create promise
 */
function addRefreshTokenToWhitelist({ jti, refreshToken, userId, caz, ip }) {
    const data = {
        jti: jti,
        hashedToken: hashToken(refreshToken),
        ip: ip || caz?.ip,
        userAgent: caz?.ua,
        fingerprint: caz?.fp,
        valid: true,
        expiresAt: new Date(Date.now() + jwtEnv.refreshExpirationDays * 24 * 60 * 60 * 1000),
        userId,
    }

    return db.refreshToken.create({ data })
}

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    generateTokens,
    addRefreshTokenToWhitelist,
}
