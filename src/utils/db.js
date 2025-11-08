const { PrismaClient } = require('@prisma/client')
const { createClient } = require('redis')
const logger = require('../config/logger')
const config = require('../config/config')

/**
 * Database Clients Singleton
 *
 * Creates and exports singleton instances of Prisma and Redis clients.
 * Implements graceful shutdown handlers to properly close connections.
 */

// Prisma Client Singleton
let db = null

const createPrismaClient = () => {
    if (!db) {
        db = new PrismaClient({
            log: ['warn', 'error'],
            datasources: {
                postgres: {
                    url: process.env.DATABASE_URL + '?connection_limit=10&pool_timeout=20',
                },
            },
        })

        const gracefulShutdown = async () => {
            if (db) {
                await db.$disconnect()
                db = null
            }
        }

        process.on('SIGINT', gracefulShutdown)
        process.on('SIGTERM', gracefulShutdown)
        process.on('beforeExit', gracefulShutdown)
    }
    return db
}

const prismaClient = createPrismaClient()

// Redis Client Singleton
let redis = null

const createRedisClient = () => {
    if (!redis) {
        redis = createClient({
            socket: {
                host: config.redis.host,
                port: config.redis.port,
                connectTimeout: 10000,
                reconnectStrategy: (retries) => {
                    if (retries > 5) {
                        logger.error('[Redis] Max reconnection attempts reached')
                        return false
                    }
                    const delay = Math.min(retries * 100, 3000)
                    logger.info(`[Redis] Reconnecting in ${delay}ms (attempt ${retries})`)
                    return delay
                },
            },
            password: config.redis.password,
        })

        // Error handling
        redis.on('error', (error) => {
            logger.error('[Redis] Connection error:', error.message)
        })

        redis.on('connect', () => {
            logger.info('[Redis] Connected successfully')
        })

        redis.on('ready', () => {
            logger.info('[Redis] Client ready')
        })

        redis.on('reconnecting', () => {
            logger.info('[Redis] Reconnecting...')
        })

        redis.on('end', () => {
            logger.info('[Redis] Connection ended')
        })

        // Connect automatically
        redis.connect().catch((error) => {
            logger.error('[Redis] Initial connection failed:', error.message)
        })
    }
    return redis
}

const redisClient = createRedisClient()

module.exports = { db: prismaClient, redis: redisClient }
