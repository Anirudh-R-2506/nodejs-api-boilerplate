const Joi = require('joi')

/**
 * Auth Validation Schemas
 *
 * Joi schemas for validating authentication endpoints.
 */

const password = (value, helpers) => {
    if (value.length < 8) {
        return helpers.message('Password must be at least 8 characters')
    }
    if (!value.match(/\d/) || !value.match(/[a-zA-Z]/)) {
        return helpers.message('Password must contain at least 1 letter and 1 number')
    }
    return value
}

const loginSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
        password: Joi.string().required(),
    }),
}

const registerSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
        password: Joi.string().required().custom(password),
        name: Joi.string().optional(),
    }),
}

const refreshSchema = {
    body: Joi.object().keys({
        refreshToken: Joi.string().required(),
    }),
}

const logoutSchema = {
    body: Joi.object().keys({
        refreshToken: Joi.string().optional(),
    }),
}

const sendVerificationOtpSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
    }),
}

const verifyEmailSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
        otp: Joi.string().required().length(6).pattern(/^\d+$/),
    }),
}

const forgotPasswordSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
    }),
}

const resetPasswordSchema = {
    body: Joi.object().keys({
        email: Joi.string().required().email().max(254),
        otp: Joi.string().required().length(6).pattern(/^\d+$/),
        newPassword: Joi.string().required().custom(password),
    }),
}

module.exports = {
    loginSchema,
    registerSchema,
    refreshSchema,
    logoutSchema,
    sendVerificationOtpSchema,
    verifyEmailSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
}
