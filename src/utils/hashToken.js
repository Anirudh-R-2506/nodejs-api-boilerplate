const crypto = require('crypto')

/**
 * Hash Token using SHA-512
 *
 * Used to securely hash tokens before storing them in the database.
 * Primarily used for refresh tokens to prevent token theft if database is compromised.
 *
 * @param {string} token - Token to hash
 * @returns {string} - Hashed token (hex string)
 *
 * @example
 * const hashedToken = hashToken(refreshToken)
 * await db.refreshToken.create({ data: { hashedToken } })
 */
function hashToken(token) {
    return crypto.createHash('sha512').update(token).digest('hex')
}

module.exports = {
    hashToken,
}
