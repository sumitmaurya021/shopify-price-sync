const app = require('../src/app');

// Vercel Serverless Functions require the Express app to be exported
// directly, without calling app.listen()
module.exports = app;
