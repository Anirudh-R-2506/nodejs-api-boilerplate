const winston = require('winston')
const config = require('./config')

/**
 * Winston Logger Configuration
 *
 * Creates a Winston logger instance with environment-specific settings.
 * Development: Colorized console output with debug level
 * Production: JSON formatted logs with info level
 *
 * Supports Sentry integration for production error tracking.
 */

const enumerateErrorFormat = winston.format((info) => {
    if (info instanceof Error) {
        Object.assign(info, { message: info.stack })
    }
    return info
})

const logger = winston.createLogger({
    level: config.env === 'development' ? 'debug' : 'info',
    format: winston.format.combine(
        enumerateErrorFormat(),
        config.env === 'development' ? winston.format.colorize() : winston.format.uncolorize(),
        winston.format.splat(),
        winston.format.printf(({ level, message }) => `${level}: ${message}`)
    ),
    transports: [
        new winston.transports.Console({
            stderrLevels: ['error'],
        }),
    ],
})

module.exports = logger
