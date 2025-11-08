/**
 * Encryption Utilities Usage Examples
 *
 * This file demonstrates how to use the encryption utilities for:
 * - AES-256-CBC encryption/decryption
 * - JSON encryption/decryption
 * - Hash generation (SHA-256, SHA-512)
 * - Secure hash comparison
 * - Token and OTP generation
 */

const encryption = require('../src/utils/encryption')

// ============================================
// Example 1: Encrypt and Decrypt Text
// ============================================
function encryptDecryptText() {
    const sensitiveData = 'my-secret-api-key-12345'

    // Encrypt
    const encrypted = encryption.encrypt(sensitiveData)
    console.log('Encrypted:', encrypted)
    // Output: "a1b2c3d4e5f6...:9f8e7d6c5b4a..." (IV:ciphertext)

    // Decrypt
    const decrypted = encryption.decrypt(encrypted)
    console.log('Decrypted:', decrypted)
    // Output: "my-secret-api-key-12345"

    console.log('Match:', sensitiveData === decrypted)
}

// ============================================
// Example 2: Encrypt and Decrypt JSON Objects
// ============================================
function encryptDecryptJson() {
    const userData = {
        ssn: '123-45-6789',
        creditCard: '4111-1111-1111-1111',
        bankAccount: '9876543210',
    }

    // Encrypt entire object
    const encryptedJson = encryption.encryptJson(userData)
    console.log('Encrypted JSON:', encryptedJson)

    // Decrypt back to object
    const decryptedJson = encryption.decryptJson(encryptedJson)
    console.log('Decrypted JSON:', decryptedJson)

    console.log('Match:', JSON.stringify(userData) === JSON.stringify(decryptedJson))
}

// ============================================
// Example 3: Hash Data (SHA-256)
// ============================================
function hashData() {
    const data = 'password123'

    // Generate hash
    const hash = encryption.hash(data)
    console.log('SHA-256 Hash:', hash)
    // Output: "ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f"

    // Hash is deterministic (same input = same hash)
    const hash2 = encryption.hash(data)
    console.log('Same hash:', hash === hash2)

    // Different input = different hash
    const differentHash = encryption.hash('password456')
    console.log('Different hash:', hash !== differentHash)
}

// ============================================
// Example 4: Secure Hash (SHA-512)
// ============================================
function secureHash() {
    const sensitiveData = 'top-secret-information'

    // Generate SHA-512 hash (more secure than SHA-256)
    const hash = encryption.hashSecure(sensitiveData)
    console.log('SHA-512 Hash:', hash)
    // Output: 128 character hash
}

// ============================================
// Example 5: Compare Hashes (Timing-Safe)
// ============================================
function compareHashes() {
    const password = 'mypassword123'

    // Hash the password
    const hash = encryption.hash(password)

    // Compare with correct password (SHA-256)
    const isValid = encryption.compareHash('mypassword123', hash, 'sha256')
    console.log('Password valid:', isValid) // true

    // Compare with incorrect password
    const isInvalid = encryption.compareHash('wrongpassword', hash, 'sha256')
    console.log('Wrong password:', isInvalid) // false

    // SHA-512 comparison
    const secureHash = encryption.hashSecure(password)
    const isValidSecure = encryption.compareHash(password, secureHash, 'sha512')
    console.log('Secure password valid:', isValidSecure) // true
}

// ============================================
// Example 6: Generate Random Tokens
// ============================================
function generateTokens() {
    // Generate 32-byte token (default)
    const token = encryption.generateToken()
    console.log('Random token (32 bytes):', token)
    // Output: 64 character hex string

    // Generate custom-size token
    const shortToken = encryption.generateToken(16)
    console.log('Short token (16 bytes):', shortToken)
    // Output: 32 character hex string

    const longToken = encryption.generateToken(64)
    console.log('Long token (64 bytes):', longToken)
    // Output: 128 character hex string
}

// ============================================
// Example 7: Generate OTPs
// ============================================
function generateOtps() {
    // Generate 6-digit OTP (default)
    const otp6 = encryption.generateOtp()
    console.log('6-digit OTP:', otp6)
    // Output: "123456"

    // Generate 4-digit OTP
    const otp4 = encryption.generateOtp(4)
    console.log('4-digit OTP:', otp4)
    // Output: "1234"

    // Generate 8-digit OTP
    const otp8 = encryption.generateOtp(8)
    console.log('8-digit OTP:', otp8)
    // Output: "12345678"
}

// ============================================
// Example 8: Generate Encryption Key
// ============================================
function generateKey() {
    // Generate a new 32-byte encryption key
    const newKey = encryption.generateEncryptionKey()
    console.log('New encryption key:', newKey)
    // Output: 64 character hex string

    console.log('⚠️  IMPORTANT: Save this key securely in your .env file!')
    console.log('ENCRYPTION_KEY=' + newKey)
}

// ============================================
// Usage in Your Application
// ============================================

/**
 * Example: Store encrypted sensitive user data
 */
async function storeEncryptedUserData(userId, sensitiveData) {
    const encrypted = encryption.encryptJson({
        ssn: sensitiveData.ssn,
        passport: sensitiveData.passport,
        dob: sensitiveData.dob,
    })

    // Store encrypted string in database
    await db.user.update({
        where: { id: userId },
        data: {
            encryptedData: encrypted,
        },
    })

    console.log('Sensitive data stored securely')
}

/**
 * Example: Retrieve and decrypt user data
 */
async function getEncryptedUserData(userId) {
    const user = await db.user.findUnique({
        where: { id: userId },
        select: { encryptedData: true },
    })

    if (user.encryptedData) {
        const decrypted = encryption.decryptJson(user.encryptedData)
        return decrypted
    }

    return null
}

/**
 * Example: Generate and verify password reset token
 */
function createPasswordResetToken(userId) {
    // Generate random token
    const token = encryption.generateToken(32)

    // Hash the token before storing in database
    const hashedToken = encryption.hash(token)

    // Store hashedToken in database with expiry
    // Return the unhashed token to send to user
    return { token, hashedToken }
}

/**
 * Example: Verify password reset token
 */
function verifyPasswordResetToken(providedToken, storedHash) {
    // Use timing-safe comparison
    return encryption.compareHash(providedToken, storedHash, 'sha256')
}

/**
 * Example: Generate and store OTP for email verification
 */
function createEmailVerificationOtp(userId) {
    // Generate 6-digit OTP
    const otp = encryption.generateOtp(6)

    // Store in database with expiry (e.g., 10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    return { otp, expiresAt }
}

/**
 * Example: Encrypt API keys before storing
 */
async function storeApiKey(userId, apiKey) {
    const encrypted = encryption.encrypt(apiKey)

    await db.userApiKey.create({
        data: {
            userId: userId,
            encryptedKey: encrypted,
        },
    })

    console.log('API key stored securely')
}

/**
 * Example: Hash file for integrity checking
 */
function generateFileChecksum(fileContent) {
    // Use SHA-512 for file integrity
    const checksum = encryption.hashSecure(fileContent)
    return checksum
}

/**
 * Example: Verify file integrity
 */
function verifyFileIntegrity(fileContent, expectedChecksum) {
    const actualChecksum = encryption.hashSecure(fileContent)
    return encryption.compareHash(fileContent, expectedChecksum, 'sha512')
}

/**
 * Example: Generate unique session identifier
 */
function generateSessionId() {
    // Generate cryptographically secure session ID
    const sessionId = encryption.generateToken(32)
    return sessionId
}

/**
 * Example: Encrypt configuration values
 */
function encryptConfig(config) {
    const encryptedConfig = {
        apiKey: encryption.encrypt(config.apiKey),
        apiSecret: encryption.encrypt(config.apiSecret),
        webhookUrl: encryption.encrypt(config.webhookUrl),
    }
    return encryptedConfig
}

/**
 * Example: Decrypt configuration values
 */
function decryptConfig(encryptedConfig) {
    const config = {
        apiKey: encryption.decrypt(encryptedConfig.apiKey),
        apiSecret: encryption.decrypt(encryptedConfig.apiSecret),
        webhookUrl: encryption.decrypt(encryptedConfig.webhookUrl),
    }
    return config
}

// ============================================
// Run Examples (uncomment to test)
// ============================================

// Uncomment to run examples:
// encryptDecryptText()
// encryptDecryptJson()
// hashData()
// secureHash()
// compareHashes()
// generateTokens()
// generateOtps()
// generateKey()

module.exports = {
    encryptDecryptText,
    encryptDecryptJson,
    hashData,
    secureHash,
    compareHashes,
    generateTokens,
    generateOtps,
    generateKey,
    storeEncryptedUserData,
    getEncryptedUserData,
    createPasswordResetToken,
    verifyPasswordResetToken,
    createEmailVerificationOtp,
    storeApiKey,
    generateFileChecksum,
    verifyFileIntegrity,
    generateSessionId,
    encryptConfig,
    decryptConfig,
}
