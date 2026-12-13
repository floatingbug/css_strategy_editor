// pm2 definition for the production backend on the VPS.
// Started by deploy/deploy.sh via `pm2 startOrReload ... --only css-strategy-api`.
//
// `interpreter: process.execPath` pins the app to the Node version that runs the
// pm2 CLI in the deploy script (nvm v22.19.0). Do not fall back to /usr/bin/node,
// which is an outdated v12 on the server.
const path = require('node:path');

module.exports = {
    apps: [
        {
            name: 'css-strategy-api',
            cwd: path.join(__dirname, '..', 'backend'),
            script: 'dist/main.js',
            interpreter: process.execPath,
            env: {
                NODE_ENV: 'production',
                PORT: '3004',
            },
            max_memory_restart: '300M',
            kill_timeout: 5000,
            time: true,
        },
    ],
};
