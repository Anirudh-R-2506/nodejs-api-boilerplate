const crypto = require('crypto')
const logger = require('../config/logger')

/**
 * Encryption Utilities
 *
 * Provides AES-256-CBC encryption/decryption for sensitive data.
 * Used for encrypting user data, tokens, and other sensitive information.
 *
 * Features:
 * - AES-256-CBC encryption
 * - Random IV generation for each encryption
 * - JSON support with automatic serialization
 * - Secure key derivation from environment variable
 * - Hash utilities (SHA-256, SHA-512)
 * - Token and OTP generation
 *
 * Security Notes:
 * - Encryption key is hashed with SHA-256 to ensure 32-byte length
 * - IV is randomly generated for each encryption operation
 * - IV is prepended to ciphertext (first 16 bytes)
 * - Never store encryption key in code - use environment variables
 */

let ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'fd6b32b257ae2ea595765e753f379f82037caff0c3450bc221a192db89cdd007'
ENCRYPTION_KEY = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest()

if (ENCRYPTION_KEY.length !== 32) {
    throw new Error(`Invalid encryption key length: ${ENCRYPTION_KEY.length} bytes. Expected 32 bytes.`)
}

const IV_LENGTH = 16
const ALGORITHM = 'aes-256-cbc'

function encrypt(text) {
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
    let encrypted = cipher.update(text)
    encrypted = Buffer.concat([encrypted, cipher.final()])
    return iv.toString('hex') + ':' + encrypted.toString('hex')
}

function decrypt(text) {
    if (!text || typeof text !== 'string') {
        return text
    }
    try {
        const textParts = text.split(':')
        if (textParts.length < 2) {
            return text
        }

        const iv = Buffer.from(textParts.shift(), 'hex')
        const encryptedText = Buffer.from(textParts.join(':'), 'hex')
        const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
        let decrypted = decipher.update(encryptedText)
        decrypted = Buffer.concat([decrypted, decipher.final()])
        return decrypted.toString()
    } catch (error) {
        return text
    }
}

function encryptObject(obj) {
    if (!obj) return obj
    const encrypted = { ...obj }
    if (obj.password) {
        encrypted.password = encrypt(obj.password)
    }
    if (obj.accessPassword) {
        encrypted.accessPassword = encrypt(obj.accessPassword)
    }
    if (obj.accessList && obj.accessListFields && Array.isArray(obj.accessList)) {
        let passwordKey
        obj.accessListFields.forEach((ele) => {
            if (ele?.sessionPassword) {
                passwordKey = ele.label
            }
        })
        encrypted.accessList = obj.accessList.map((ele) => {
            ele[passwordKey] = encrypt(ele[passwordKey])
            return ele
        })
    }
    return encrypted
}

function decryptObject(obj) {
    if (!obj) return obj
    const decrypted = { ...obj }
    if (obj.password) {
        decrypted.password = decrypt(obj.password)
    }
    if (obj.accessPassword) {
        decrypted.accessPassword = decrypt(obj.accessPassword)
    }
    if (obj.accessList && obj.accessListFields && Array.isArray(obj.accessList)) {
        let passwordKey
        obj.accessListFields.forEach((ele) => {
            if (ele?.sessionPassword) {
                passwordKey = ele.label
            }
        })
        decrypted.accessList = obj.accessList.map((ele) => {
            ele[passwordKey] = decrypt(ele[passwordKey])
            return ele
        })
    }
    return decrypted
}

/**
 * Encrypt JSON object
 * @param {Object} obj - Object to encrypt
 * @returns {string} Encrypted JSON string
 */
function encryptJson(obj) {
    try {
        if (!obj) {
            throw new Error('Object to encrypt cannot be null or undefined')
        }
        const jsonString = JSON.stringify(obj)
        return encrypt(jsonString)
    } catch (error) {
        logger.error('JSON encryption failed:', error.message)
        throw new Error(`JSON encryption failed: ${error.message}`)
    }
}

/**
 * Decrypt JSON object
 * @param {string} encryptedJson - Encrypted JSON string
 * @returns {Object} Decrypted object
 */
function decryptJson(encryptedJson) {
    try {
        if (!encryptedJson) {
            throw new Error('Encrypted JSON cannot be empty')
        }
        const decryptedString = decrypt(encryptedJson)
        return JSON.parse(decryptedString)
    } catch (error) {
        logger.error('JSON decryption failed:', error.message)
        throw new Error(`JSON decryption failed: ${error.message}`)
    }
}

/**
 * Generate a secure random encryption key
 * This is a utility function for generating new keys.
 * DO NOT use this in production - keys should be generated once and stored securely.
 * @returns {string} 32-byte (256-bit) key as hex string
 */
function generateEncryptionKey() {
    return crypto.randomBytes(32).toString('hex')
}

/**
 * Hash data using SHA-256
 * @param {string} data - Data to hash
 * @returns {string} Hex-encoded hash
 */
function hash(data) {
    return crypto.createHash('sha256').update(data).digest('hex')
}

/**
 * Hash data using SHA-512 (more secure, used for sensitive data)
 * @param {string} data - Data to hash
 * @returns {string} Hex-encoded hash
 */
function hashSecure(data) {
    return crypto.createHash('sha512').update(data).digest('hex')
}

/**
 * Compare hash with data (constant-time comparison to prevent timing attacks)
 * @param {string} data - Plain data
 * @param {string} hashValue - Hash to compare against
 * @param {string} algorithm - Hash algorithm ('sha256' or 'sha512')
 * @returns {boolean} True if hash matches
 */
function compareHash(data, hashValue, algorithm = 'sha256') {
    const dataHash = crypto.createHash(algorithm).update(data).digest('hex')

    // Use timingSafeEqual for constant-time comparison
    try {
        return crypto.timingSafeEqual(Buffer.from(dataHash, 'hex'), Buffer.from(hashValue, 'hex'))
    } catch (error) {
        // If lengths don't match, timingSafeEqual throws
        return false
    }
}

/**
 * Generate random token
 * @param {number} bytes - Number of random bytes (default: 32)
 * @returns {string} Hex-encoded random token
 */
function generateToken(bytes = 32) {
    return crypto.randomBytes(bytes).toString('hex')
}

/**
 * Generate random numeric OTP
 * @param {number} digits - Number of digits (default: 6)
 * @returns {string} Numeric OTP
 */
function generateOtp(digits = 6) {
    const min = Math.pow(10, digits - 1)
    const max = Math.pow(10, digits) - 1
    return Math.floor(min + crypto.randomInt(max - min + 1)).toString()
}

module.exports = {
    encrypt,
    decrypt,
    encryptObject,
    decryptObject,
    encryptJson,
    decryptJson,
    generateEncryptionKey,
    hash,
    hashSecure,
    compareHash,
    generateToken,
    generateOtp,
}
