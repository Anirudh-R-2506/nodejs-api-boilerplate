/**
 * API Version 1 Routes
 *
 * Central registry for all v1 API routes.
 * Add new route modules here.
 */

const express = require('express')
const authRoute = require('./auth/auth.route')
const usersRoute = require('./users/users.route')
const notificationsRoute = require('./notifications/notifications.route')

const router = express.Router()

const defaultRoutes = [
    {
        path: '/auth',
        route: authRoute,
    },
    {
        path: '/users',
        route: usersRoute,
    },
    {
        path: '/notifications',
        route: notificationsRoute,
    },
]

defaultRoutes.forEach((route) => {
    router.use(route.path, route.route)
})

module.exports = router
