const passport = require('passport')
require('../config/passport') // Import passport configuration
const httpStatus = require('http-status')
const logger = require('../config/logger')

/**
 * Authentication Middleware
 *
 * Validates JWT token from Authorization header and ensures fingerprint matches.
 * This prevents token sharing across different devices/browsers.
 *
 * Usage:
 * router.get('/protected', authMiddleware, controller.handler)
 */
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization

    if (authHeader && authHeader.startsWith('Bearer ')) {
        return passport.authenticate('jwt', { session: false }, (err, data) => {
            if (err) {
                return res.status(httpStatus.UNAUTHORIZED).json({ message: 'Unauthorized' })
            }

            // Validate fingerprint to prevent token sharing
            if (data.fp !== req.caz.fp) {
                logger.error(`Invalid fingerprint: ${req.caz.fp} - expected: ${data.fp}. User ID: ${data.id}`)
                return res.status(httpStatus.UNAUTHORIZED).json({ message: 'Unauthorized' })
            }

            req.auth = data
            req.user = data
            return next()
        })(req, res, next)
    }

    return res.status(httpStatus.UNAUTHORIZED).json({ message: 'Unauthorized' })
}

module.exports = authMiddleware
