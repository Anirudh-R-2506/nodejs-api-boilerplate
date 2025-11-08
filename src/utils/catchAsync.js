/**
 * Async Error Handler Wrapper
 *
 * Wraps async route handlers to catch promise rejections and pass them to Express error handlers.
 * This eliminates the need for try-catch blocks in every controller.
 *
 * @param {Function} fn - Async function to wrap
 * @returns {Function} - Wrapped function that catches errors
 *
 * @example
 * const getUser = catchAsync(async (req, res) => {
 *   const user = await db.user.findUnique({ where: { id: req.params.id } })
 *   res.json(user)
 * })
 */
const catchAsync = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err) => next(err))
}

module.exports = catchAsync
