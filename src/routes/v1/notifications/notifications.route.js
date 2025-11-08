const express = require('express')
const { authMiddleware } = require('../../../middlewares/auth')
const validate = require('../../../middlewares/validate')
const notificationsValidations = require('./notifications.validations')
const notificationsController = require('./notifications.controller')

const router = express.Router()

/**
 * Notification Routes
 *
 * All routes require authentication.
 * Provides in-app notification management for users.
 */

// Get user notifications (paginated)
router.get('/', authMiddleware, validate(notificationsValidations.getNotifications), notificationsController.getNotifications)

// Get unread notification count
router.get('/unread-count', authMiddleware, notificationsController.getUnreadCount)

// Mark all notifications as read
router.post('/read-all', authMiddleware, notificationsController.markAllAsRead)

// Mark single notification as read
router.post('/:id/read', authMiddleware, validate(notificationsValidations.markAsRead), notificationsController.markAsRead)

// Delete notification
router.delete('/:id', authMiddleware, validate(notificationsValidations.deleteNotification), notificationsController.deleteNotification)

module.exports = router
