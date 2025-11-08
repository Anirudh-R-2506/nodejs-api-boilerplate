const Joi = require('joi')
const { objectId } = require('../../../utils/custom.validation')

/**
 * Get notifications validation
 */
const getNotifications = {
    query: Joi.object().keys({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(20),
        unreadOnly: Joi.boolean().default(false),
    }),
}

/**
 * Mark notification as read validation
 */
const markAsRead = {
    params: Joi.object().keys({
        id: Joi.string().custom(objectId).required(),
    }),
}

/**
 * Delete notification validation
 */
const deleteNotification = {
    params: Joi.object().keys({
        id: Joi.string().custom(objectId).required(),
    }),
}

module.exports = {
    getNotifications,
    markAsRead,
    deleteNotification,
}
