/**
 * Users Controller
 *
 * Handles user management operations (protected endpoints)
 */

const catchAsync = require('../../../utils/catchAsync')
const ApiError = require('../../../utils/ApiError')
const httpStatus = require('http-status')
const { db } = require('../../../utils/db')

/**
 * Get current user profile
 * GET /v1/users/me
 */
const getMe = catchAsync(async (req, res) => {
    const user = await db.user.findUnique({
        where: { id: req.user.id },
        select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            verified: true,
            active: true,
            createdAt: true,
            updatedAt: true,
            lastLoginAt: true,
        },
    })

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
    }

    res.json({ user })
})

/**
 * Get user by ID
 * GET /v1/users/:id
 */
const getUser = catchAsync(async (req, res) => {
    const { id } = req.params

    const user = await db.user.findUnique({
        where: { id },
        select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            verified: true,
            createdAt: true,
        },
    })

    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found')
    }

    res.json({ user })
})

/**
 * Get all users (paginated)
 * GET /v1/users
 */
const getUsers = catchAsync(async (req, res) => {
    const { page, limit, search } = req.query

    const skip = (page - 1) * limit

    const where = search
        ? {
              OR: [{ email: { contains: search, mode: 'insensitive' } }, { name: { contains: search, mode: 'insensitive' } }],
          }
        : {}

    const [users, total] = await Promise.all([
        db.user.findMany({
            where,
            select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                verified: true,
                createdAt: true,
            },
            skip,
            take: limit,
            orderBy: {
                createdAt: 'desc',
            },
        }),
        db.user.count({ where }),
    ])

    res.json({
        users,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    })
})

/**
 * Update user
 * PATCH /v1/users/:id
 */
const updateUser = catchAsync(async (req, res) => {
    const { id } = req.params
    const { name, avatar } = req.body

    // Only allow users to update their own profile
    if (id !== req.user.id) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only update your own profile')
    }

    const user = await db.user.update({
        where: { id },
        data: {
            name,
            avatar,
        },
        select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            verified: true,
            updatedAt: true,
        },
    })

    res.json({ user })
})

/**
 * Delete user
 * DELETE /v1/users/:id
 */
const deleteUser = catchAsync(async (req, res) => {
    const { id } = req.params

    // Only allow users to delete their own account
    if (id !== req.user.id) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only delete your own account')
    }

    // Soft delete by deactivating
    await db.user.update({
        where: { id },
        data: {
            active: false,
        },
    })

    res.json({ message: 'Account deactivated successfully' })
})

module.exports = {
    getMe,
    getUser,
    getUsers,
    updateUser,
    deleteUser,
}
