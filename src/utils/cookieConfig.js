const config = require('../config/config')

/**
 * Cookie Configuration
 *
 * Generates secure cookie configuration for HTTP-only cookies.
 * Automatically adjusts security settings based on environment.
 *
 * @param {number} maxAge - Cookie expiration time in milliseconds
 * @returns {Object} - Cookie configuration object
 */
function getCookieConfig(maxAge = 30 * 24 * 60 * 60 * 1000) {
    return {
        httpOnly: true,
        secure: config.env === 'production', // HTTPS only in production
        sameSite: config.env === 'production' ? 'strict' : 'lax',
        maxAge,
    }
}

module.exports = {
    getCookieConfig,
}
