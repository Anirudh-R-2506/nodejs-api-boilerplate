const express = require('express')

/**
 * Root Route
 *
 * Health check endpoint for monitoring and load balancers.
 */

const router = express.Router()

router.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'API is running',
        version: global.APP_VERSION,
        uptime: Math.floor((new Date() - global.APP_START_TIME) / 1000),
        timestamp: new Date().toISOString(),
    })
})

router.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        uptime: Math.floor((new Date() - global.APP_START_TIME) / 1000),
        timestamp: new Date().toISOString(),
    })
})

module.exports = router
