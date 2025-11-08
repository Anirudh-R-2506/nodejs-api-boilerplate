const passport = require('passport')
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt')
const config = require('./config')
const { db } = require('../utils/db')

/**
 * Passport JWT Strategy Configuration
 *
 * Configures Passport to use JWT strategy for authentication.
 * Extracts JWT from Authorization Bearer header and validates against database.
 */

const jwtOptions = {
    secretOrKey: config.jwt.secret,
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
}

const jwtVerify = async (payload, done) => {
    try {
        const user = await db.user.findUnique({
            where: { id: payload.userId },
            select: {
                id: true,
                email: true,
                name: true,
                verified: true,
                active: true,
            },
        })

        if (!user) {
            return done(null, false)
        }

        if (!user.active) {
            return done(null, false)
        }

        // Attach fingerprint from JWT payload to user object for middleware validation
        done(null, { ...user, fp: payload.fp })
    } catch (error) {
        done(error, false)
    }
}

passport.use(new JwtStrategy(jwtOptions, jwtVerify))

module.exports = passport
