const dotenv = require('dotenv')
const path = require('path')
const Joi = require('joi')

dotenv.config({ path: path.join(__dirname, '../../.env') })

const envVarsSchema = Joi.object()
    .keys({
        // Environment
        NODE_ENV: Joi.string().valid('production', 'development', 'test').required(),
        PORT: Joi.number().default(3000),
        TZ: Joi.string().default('UTC'),

        // Database
        DATABASE_URL: Joi.string().required().description('PostgreSQL connection string'),

        // Redis (for queues)
        REDIS_HOST: Joi.string().default('localhost').description('Redis host'),
        REDIS_PORT: Joi.number().default(6379).description('Redis port'),
        REDIS_DB: Joi.number().default(0).description('Redis database number'),
        REDIS_PASSWORD: Joi.string().allow('').description('Redis password'),

        // JWT
        JWT_SECRET: Joi.string().required().description('JWT secret key'),
        JWT_ACCESS_EXPIRATION_MINUTES: Joi.number().default(30).description('Access token expiration in minutes'),
        JWT_REFRESH_EXPIRATION_DAYS: Joi.number().default(30).description('Refresh token expiration in days'),

        // Email (Gmail SMTP)
        SMTP_HOST: Joi.string().default('smtp.gmail.com').description('SMTP host'),
        SMTP_PORT: Joi.number().default(587).description('SMTP port'),
        SMTP_USER: Joi.string().required().description('SMTP username'),
        SMTP_PASS: Joi.string().required().description('SMTP password or app password'),
        EMAIL_FROM: Joi.string().required().description('From email address'),

        // Email Branding
        EMAIL_COMPANY_NAME: Joi.string().default('MyApp').description('Company name for emails'),
        EMAIL_LOGO_URL: Joi.string().default('').description('Logo URL for emails'),
        EMAIL_PRIMARY_COLOR: Joi.string().default('#007bff').description('Primary color for emails'),
        EMAIL_SUPPORT_EMAIL: Joi.string().description('Support email address'),

        // Encryption
        ENCRYPTION_KEY: Joi.string().required().description('Encryption key (32-byte hex string)'),

        // Optional Services
        SENTRY_DSN: Joi.string().allow('').description('Sentry DSN for error tracking'),
        DISCORD_WEBHOOK: Joi.string().allow('').description('Discord webhook URL'),
    })
    .unknown()

const { value: envVars, error } = envVarsSchema.prefs({ errors: { label: 'key' } }).validate(process.env)

if (error) {
    throw new Error(`Config validation error: ${error.message}`)
}

module.exports = {
    // Environment
    env: envVars.NODE_ENV,
    port: envVars.PORT,
    tz: envVars.TZ,

    // Database
    database: {
        url: envVars.DATABASE_URL,
    },

    // Redis
    redis: {
        host: envVars.REDIS_HOST,
        port: envVars.REDIS_PORT,
        db: envVars.REDIS_DB,
        password: envVars.REDIS_PASSWORD,
    },

    // JWT
    jwt: {
        secret: envVars.JWT_SECRET,
        accessExpirationMinutes: envVars.JWT_ACCESS_EXPIRATION_MINUTES,
        refreshExpirationDays: envVars.JWT_REFRESH_EXPIRATION_DAYS,
    },

    // Email
    email: {
        smtp: {
            host: envVars.SMTP_HOST,
            port: envVars.SMTP_PORT,
            user: envVars.SMTP_USER,
            pass: envVars.SMTP_PASS,
        },
        from: envVars.EMAIL_FROM,
        branding: {
            companyName: envVars.EMAIL_COMPANY_NAME,
            logoUrl: envVars.EMAIL_LOGO_URL,
            primaryColor: envVars.EMAIL_PRIMARY_COLOR,
            supportEmail: envVars.EMAIL_SUPPORT_EMAIL || envVars.EMAIL_FROM,
        },
    },

    // Encryption
    encryption: {
        key: envVars.ENCRYPTION_KEY,
    },

    // Optional Services
    sentry: {
        dsn: envVars.SENTRY_DSN,
    },
    discord: {
        webhook: envVars.DISCORD_WEBHOOK,
    },
}
