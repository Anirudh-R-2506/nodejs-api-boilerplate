const Joi = require('joi')
const httpStatus = require('http-status')
const pick = require('../utils/pick')
const ApiError = require('../utils/ApiError')
const logger = require('../config/logger')

/**
 * Validation Middleware
 *
 * Validates request data (params, query, body) against Joi schemas.
 * Throws ApiError with detailed validation messages if validation fails.
 *
 * Usage:
 * const schema = {
 *   body: Joi.object().keys({
 *     email: Joi.string().required().email(),
 *     password: Joi.string().required(),
 *   }),
 * }
 * router.post('/login', validate(schema), controller.login)
 */
const validate = (schema) => (req, res, next) => {
    const validSchema = pick(schema, ['params', 'query', 'body'])
    const object = pick(req, Object.keys(validSchema))
    const { value, error } = Joi.compile(validSchema).prefs({ errors: { label: 'key' }, abortEarly: false }).validate(object)

    if (error) {
        const errorMessage = error.details.map((details) => details.message).join(', ')
        return next(new ApiError(httpStatus.BAD_REQUEST, errorMessage))
    }

    // Safely assign validated values to request object
    try {
        if (value.params) {
            Object.keys(value.params).forEach((key) => {
                req.params[key] = value.params[key]
            })
        }
        if (value.query) {
            Object.keys(value.query).forEach((key) => {
                req.query[key] = value.query[key]
            })
        }
        if (value.body) {
            Object.keys(value.body).forEach((key) => {
                req.body[key] = value.body[key]
            })
        }
    } catch (err) {
        logger.warn('Validation assignment warning:', err.message)
    }

    return next()
}

module.exports = validate
