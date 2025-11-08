const httpStatus = require('http-status')
const catchAsync = require('../../../utils/catchAsync')
const notificationService = require('../../../services/notification')
const { pick } = require('../../../utils/pick')

/**
 * Get user notifications with pagination
 * @route GET /v1/notifications
 * @access Private
 */
const getNotifications = catchAsync(async (req, res) => {
    const userId = req.auth.userId
    const options = pick(req.query, ['page', 'limit', 'unreadOnly'])

    // Convert string query params to proper types
    if (options.page) options.page = parseInt(options.page)
    if (options.limit) options.limit = parseInt(options.limit)
    if (options.unreadOnly === 'true') options.unreadOnly = true

    const result = await notificationService.getUserNotifications(userId, options)

    res.status(httpStatus.OK).json({
        success: true,
        data: result.notifications,
        pagination: result.pagination,
    })
})

/**
 * Get unread notification count
 * @route GET /v1/notifications/unread-count
 * @access Private
 */
const getUnreadCount = catchAsync(async (req, res) => {
    const userId = req.auth.userId
    const count = await notificationService.getUnreadNotificationCount(userId)

    res.status(httpStatus.OK).json({
        success: true,
        data: { count },
    })
})

/**
 * Mark notification as read
 * @route POST /v1/notifications/:id/read
 * @access Private
 */
const markAsRead = catchAsync(async (req, res) => {
    const { id } = req.params
    const userId = req.auth.userId

    const notification = await notificationService.markNotificationAsRead(id, userId)

    res.status(httpStatus.OK).json({
        success: true,
        data: notification,
        message: 'Notification marked as read',
    })
})

/**
 * Mark all notifications as read
 * @route POST /v1/notifications/read-all
 * @access Private
 */
const markAllAsRead = catchAsync(async (req, res) => {
    const userId = req.auth.userId
    const result = await notificationService.markAllNotificationsAsRead(userId)

    res.status(httpStatus.OK).json({
        success: true,
        data: { count: result.count },
        message: `${result.count} notification(s) marked as read`,
    })
})

/**
 * Delete notification
 * @route DELETE /v1/notifications/:id
 * @access Private
 */
const deleteNotification = catchAsync(async (req, res) => {
    const { id } = req.params
    const userId = req.auth.userId

    await notificationService.deleteNotification(id, userId)

    res.status(httpStatus.OK).json({
        success: true,
        message: 'Notification deleted successfully',
    })
})

module.exports = {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
}
