/**
 * Custom API Error Class
 *
 * Used throughout the application to throw standardized errors.
 * All operational errors should use this class for consistent error handling.
 *
 * @example
 * throw new ApiError(404, 'User not found')
 */
class ApiError extends Error {
    constructor(statusCode, message, isOperational = true, stack = '') {
        super(message)
        this.statusCode = statusCode
        this.isOperational = isOperational
        if (stack) {
            this.stack = stack
        } else {
            Error.captureStackTrace(this, this.constructor)
        }
    }
}

module.exports = ApiError
