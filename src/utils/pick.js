/**
 * Object Property Picker
 *
 * Creates a new object with only the specified keys from the source object.
 * Useful for extracting specific properties from request objects.
 *
 * @param {Object} object - Source object
 * @param {string[]} keys - Array of keys to pick
 * @returns {Object} - New object with only the specified keys
 *
 * @example
 * const userData = pick(req.body, ['name', 'email', 'password'])
 */
const pick = (object, keys) => {
    return keys.reduce((obj, key) => {
        if (object && Object.prototype.hasOwnProperty.call(object, key)) {
            obj[key] = object[key]
        }
        return obj
    }, {})
}

module.exports = pick
