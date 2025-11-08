const { v4: uuidv4 } = require('uuid')

/**
 * Request ID Middleware
 *
 * Generates a unique UUID for each request to enable request tracing.
 * Useful for debugging and correlating logs across distributed systems.
 *
 * The request ID is:
 * - Added to req.requestId
 * - Added to res.locals.requestId
 * - Sent in X-Request-Id response header
 */
function requestIdMiddleware(req, res, next) {
    const requestId = uuidv4()
    req.requestId = requestId
    res.locals.requestId = requestId
    res.setHeader('X-Request-Id', requestId)
    next()
}

module.exports = {
    requestIdMiddleware,
}
