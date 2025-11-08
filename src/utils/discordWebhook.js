const axios = require('axios');
const config = require('../config/config')
const logger = require('../config/logger')

module.exports = (message) => {
    axios
        .post(config.discordWebhook, {
            embeds: [
                {
                    description: message,
                    color: 5526756,
                },
            ],
        })
        .then(() => {
            console.log('Message sent to Discord webhook successfully')
        })
        .catch((error) => {
            console.error('Error sending message to Discord webhook:', error)
        })
    logger.info(message)
}