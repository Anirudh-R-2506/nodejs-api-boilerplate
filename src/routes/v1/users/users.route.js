/**
 * Users Router
 *
 * User management endpoints (all protected)
 */

const express = require('express')
const usersController = require('./users.controller')
const validate = require('../../../middlewares/validate')
const { getUserSchema, updateUserSchema, getUsersSchema } = require('./users.validations')
const authMiddleware = require('../../../middlewares/auth')

const router = express.Router()

// All routes require authentication
router.use(authMiddleware)

// User routes
router.get('/me', usersController.getMe)
router.get('/', validate(getUsersSchema), usersController.getUsers)
router.get('/:id', validate(getUserSchema), usersController.getUser)
router.patch('/:id', validate(updateUserSchema), usersController.updateUser)
router.delete('/:id', validate(getUserSchema), usersController.deleteUser)

module.exports = router
