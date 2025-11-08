/**
 * CAZ Middleware: Customer A to Z
 *
 * Unique customer identification framework that creates a fingerprint based on:
 * - IP address
 * - User agent
 * - Accept headers
 * - DNT (Do Not Track)
 * - Accept-Language
 *
 * This fingerprint is used to prevent token sharing across devices.
 */

const useragent = require('useragent')
const geoLite = require('geoip-lite')
const murmurhash3js = require('murmurhash3js')

// Headers to check for IP addresses in order of precedence
const HEADERS_IP_ATTRIBUTES_ORDER = ['X_FORWARDED_FOR', 'HTTP_X_FORWARDED_FOR', 'HTTP_CLIENT_IP', 'HTTP_X_REAL_IP', 'HTTP_X_FORWARDED', 'HTTP_X_CLUSTER_CLIENT_IP', 'HTTP_FORWARDED_FOR', 'HTTP_FORWARDED', 'HTTP_VIA', 'X-REAL-IP', 'X-CLUSTER-CLIENT-IP', 'X_FORWARDED', 'FORWARDED_FOR', 'CF-CONNECTING-IP', 'TRUE-CLIENT-IP', 'FASTLY-CLIENT-IP', 'FORWARDED']

// Possible user agent header variations
const USER_AGENT_HEADERS = ['USER_AGENT', 'HTTP_USER_AGENT', 'X_DEVICE_USER_AGENT', 'X_ORIGINAL_USER_AGENT', 'X_OPERAMINI_PHONE_UA', 'X_SKYFIRE_PHONE', 'X_BOLT_PHONE_UA', 'DEVICE_STOCK_UA', 'X_UCBROWSER_DEVICE_UA', 'FROM']

// Private IP prefixes for filtering
const PRIVATE_IP_PREFIX = [
    '0.',
    '10.',
    // Carrier-grade NAT (100.64.0.0/10)
    ...Array.from({ length: 64 }, (_, i) => `100.${i + 64}.`),
    '169.254.',
    // Private IP range 172.16.0.0/12
    ...Array.from({ length: 16 }, (_, i) => `172.${i + 16}.`),
    '192.0.0.',
    '192.0.2.',
    '192.168.',
    // Reserved for inter-network communications
    '198.18.',
    '198.19.',
    '198.51.100.',
    '203.0.113.',
    // Multicast
    ...Array.from({ length: 16 }, (_, i) => `${i + 224}.`),
    // Reserved
    ...Array.from({ length: 16 }, (_, i) => `${i + 240}.`),
    // IPv6 related
    '::',
    '::ffff:',
    '2001:10:',
    '2001:20:',
    '2001::',
    '2001:2::',
    '2001:db8:',
    'fc00:',
    'fe80:',
    'ff00:',
]

// Loopback IP prefixes
const LOOPBACK_PREFIX = ['127.', '::1']

// Combined non-public IP prefixes
const NON_PUBLIC_IP_PREFIX = [...PRIVATE_IP_PREFIX, ...LOOPBACK_PREFIX]

/**
 * Check if an IP address is public
 */
function isPublicIp(ip) {
    if (!ip) return false
    return !NON_PUBLIC_IP_PREFIX.some((prefix) => ip.startsWith(prefix))
}

/**
 * Normalize request headers
 */
function normalizeHeaders(headers) {
    const normalized = {}
    Object.keys(headers).forEach((key) => {
        const normalizedKey = key.toUpperCase().replace(/-/g, '_')
        normalized[normalizedKey] = headers[key]
    })
    return normalized
}

/**
 * Extract the client IP from a comma-separated list
 */
function extractClientIp(ips, order = 'left-most') {
    if (!ips) return ''
    const ipList = ips
        .split(',')
        .map((ip) => ip.trim())
        .filter(Boolean)
    if (ipList.length === 0) return ''
    return order === 'right-most' ? ipList[ipList.length - 1] : ipList[0]
}

/**
 * CAZ Middleware Function
 */
function caz(options = {}) {
    const { requestHeadersOrder = HEADERS_IP_ATTRIBUTES_ORDER, publicOnly = false, proxyOrder = 'left-most' } = options

    return (req, res, next) => {
        const normalizedHeaders = normalizeHeaders(req.headers)

        // Find the first matching header that contains an IP
        let headerValue = null
        let ipHeaderName = null

        for (const header of requestHeadersOrder) {
            if (normalizedHeaders[header]) {
                headerValue = normalizedHeaders[header]
                ipHeaderName = header
                break
            }
        }

        // Extract the client IP from the header value
        let ip = ''
        if (headerValue) {
            ip = extractClientIp(headerValue, proxyOrder)
        }

        // Fall back to connection info if no headers matched
        if (!ip) {
            ip = req.connection?.remoteAddress || req.socket?.remoteAddress || req.connection?.socket?.remoteAddress || ''
        }

        // Remove IPv6 prefix if present
        ip = ip.replace(/^::ffff:/, '')

        // Determine if the IP is public
        const isPublic = isPublicIp(ip)

        // If publicOnly is true and IP is not public, set IP to empty
        if (publicOnly && !isPublic) {
            ip = ''
        }

        const ipData = geoLite.lookup(ip)

        // Get user agent
        let userAgent = 'Unknown'
        let uaHeaderName = 'Unknown'
        for (const header of USER_AGENT_HEADERS) {
            if (normalizedHeaders[header]) {
                userAgent = normalizedHeaders[header]
                uaHeaderName = header
                break
            }
        }

        let uaData = {}
        if (userAgent !== 'Unknown') {
            const ua = useragent.lookup(userAgent).toJSON()
            uaData = {
                family: ua.family,
                major: ua.major,
                minor: ua.minor,
                patch: ua.patch,
                device: ua.device.toJSON(),
                os: ua.os.toJSON(),
            }
        }

        // Headers
        let headers = {
            accept: normalizedHeaders['ACCEPT'] || '',
            dnt: normalizedHeaders['DNT'] || '',
            languages: normalizedHeaders['ACCEPT_LANGUAGE'] || '',
        }

        // Create fingerprint hash
        const hashText = `${ip}~~~${userAgent}~~~${headers.accept}~~~${headers.dnt}~~~${headers.languages}`
        const fp = murmurhash3js.x64.hash128(hashText)

        // Attach client info to request
        req.caz = {
            fp,
            ip,
            ipHeaderName,
            ipData,
            ua: userAgent,
            uaHeaderName,
            uaData,
            isPublic,
            isValid: Boolean(ip),
            headers,
        }

        res.setHeader('X-CAZ', fp)

        next()
    }
}

module.exports = caz
