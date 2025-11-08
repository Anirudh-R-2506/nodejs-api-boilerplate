const httpStatus = require('http-status')
const config = require('../config/config')
const logger = require('../config/logger')
const ApiError = require('../utils/ApiError')

/**
 * Error Handling Middlewares
 *
 * Two-stage error handling:
 * 1. errorConverter: Converts any error to ApiError format
 * 2. errorHandler: Sends formatted error response to client
 */

/**
 * Error Converter Middleware
 * Converts non-ApiError errors to ApiError instances
 */
const errorConverter = (err, req, res, next) => {
    let error = err
    if (!(error instanceof ApiError)) {
        const statusCode = error.statusCode ? httpStatus.BAD_REQUEST : httpStatus.INTERNAL_SERVER_ERROR
        const message = error.message || httpStatus[statusCode]
        error = new ApiError(statusCode, message, false, err.stack)
    }
    next(error)
}

/**
 * Error Handler Middleware
 * Sends formatted error response to client
 */
const errorHandler = (err, req, res, next) => {
    let { statusCode, message: originalMessage, stack } = err
    let message = originalMessage

    // Hide error details in production for non-operational errors
    if (config.env === 'production' && !err.isOperational) {
        statusCode = httpStatus.INTERNAL_SERVER_ERROR
        message = httpStatus[httpStatus.INTERNAL_SERVER_ERROR]
    }

    res.locals.errorMessage = err.message

    const response = {
        status: statusCode,
        message,
        ...(config.env === 'development' && { stack }),
        requestId: res.locals.requestId,
    }

    logger.error(`Request ID: ${req.requestId || 'N/A'}\n${originalMessage}\n${stack}`)

    res.status(statusCode).send(response)
}

module.exports = {
    errorConverter,
    errorHandler,
}
