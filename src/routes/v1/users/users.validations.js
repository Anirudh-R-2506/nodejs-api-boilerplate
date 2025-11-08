const Joi = require('joi')

/**
 * Users Validation Schemas
 *
 * Joi schemas for validating user endpoints.
 */

const getUserSchema = {
    params: Joi.object().keys({
        id: Joi.string().uuid().required(),
    }),
}

const updateUserSchema = {
    params: Joi.object().keys({
        id: Joi.string().uuid().required(),
    }),
    body: Joi.object().keys({
        name: Joi.string().optional(),
        avatar: Joi.string().uri().optional(),
    }),
}

const getUsersSchema = {
    query: Joi.object().keys({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(10),
        search: Joi.string().optional(),
    }),
}

module.exports = {
    getUserSchema,
    updateUserSchema,
    getUsersSchema,
}
