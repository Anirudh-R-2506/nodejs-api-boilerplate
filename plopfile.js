/**
 * Plop Generator Configuration
 *
 * Generates complete route modules with controller, route, and validation files.
 *
 * Usage: bun run generate
 */

const APP_NAME = 'Node.js API Boilerplate'

module.exports = (plop) => {
    plop.setGenerator('route', {
        description: 'Create a new API endpoint',
        prompts: [
            {
                type: 'list',
                name: 'AppName',
                message: `You are about to create a new endpoint for ${APP_NAME}, press enter to continue...`,
                choices: [APP_NAME],
            },
            {
                type: 'input',
                name: 'name',
                message: 'What is your endpoint name? (e.g., posts, comments, products)',
            },
        ],
        actions: (data) => {
            const path = 'src/routes/v1/'
            const actions = []

            actions.push({
                type: 'add',
                path: path + '{{camelCase name}}/{{camelCase name}}.controller.js',
                templateFile: 'templates/routes/controller.hbs',
            })

            actions.push({
                type: 'add',
                path: path + '{{camelCase name}}/{{camelCase name}}.route.js',
                templateFile: 'templates/routes/route.hbs',
            })

            actions.push({
                type: 'add',
                path: path + '{{camelCase name}}/{{camelCase name}}.validations.js',
                templateFile: 'templates/routes/validations.hbs',
            })

            actions.push({
                type: 'append',
                path: path + 'index.js',
                pattern: /const defaultRoutes = \[/,
                template: `    {\n        path: '/{{camelCase name}}',\n        route: require('./{{camelCase name}}/{{camelCase name}}.route'),\n    },`,
            })

            return actions
        },
    })
}
